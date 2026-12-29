// Runs in the Worker cron, outside any request: retention and webhook events.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { STRAVA_API_BASE_URL, STRAVA_REFRESH_WINDOW_SECONDS } from "./constants";
import { decodeEncryptionKey, decryptToken, encryptToken, tokenEncryptionContext } from "./crypto";
import { normalizeStravaActivity, stravaSummaryActivitySchema } from "./activity-sync";
import { refreshAccessToken } from "./transport";
import type { Database } from "@/src/types/database";

export type StravaWorkerEnv = {
  NEXT_PUBLIC_SUPABASE_URL: string;
  SUPABASE_SECRET_KEY: string;
  STRAVA_CLIENT_ID?: string;
  STRAVA_CLIENT_SECRET?: string;
  STRAVA_TOKEN_ENCRYPTION_KEY?: string;
};

type Admin = SupabaseClient<Database>;
type Event = Database["public"]["Tables"]["strava_webhook_events"]["Row"];
type Access = { state: "ok"; token: string } | { state: "revoked" } | { state: "retry" };

// One attempt a minute: keep trying well beyond a day, inside the 48 hours of API Policy 6.3.
const MAX_ATTEMPTS = 2000;

/**
 * A webhook event is only a hint. Strava itself confirms whether the athlete's
 * authorization still exists: by accepting the current token, or a refresh.
 */
async function refreshAccess(admin: Admin, env: StravaWorkerEnv, athleteId: string, fetcher: typeof fetch): Promise<Access> {
  const clientId = env.STRAVA_CLIENT_ID;
  const clientSecret = env.STRAVA_CLIENT_SECRET;
  if (!clientId || !clientSecret || !env.STRAVA_TOKEN_ENCRYPTION_KEY) return { state: "retry" };
  const key = decodeEncryptionKey(env.STRAVA_TOKEN_ENCRYPTION_KEY);
  const lockToken = crypto.randomUUID();
  const { data, error } = await admin.rpc("claim_strava_token_refresh", {
    p_athlete_id: athleteId,
    p_refresh_before: new Date(Date.now() + STRAVA_REFRESH_WINDOW_SECONDS * 1000).toISOString(),
    p_lock_token: lockToken,
    p_lease_seconds: 30,
  });
  const lease = data?.[0];
  if (!error && lease?.refresh_state === "VALID" && lease.access_token_ciphertext && lease.access_token_iv) {
    const token = await decryptToken(
      { ciphertext: lease.access_token_ciphertext, iv: lease.access_token_iv },
      key,
      tokenEncryptionContext(athleteId, "access"),
    );
    const response = await fetcher(`${STRAVA_API_BASE_URL}/athlete`, { headers: { Authorization: `Bearer ${token}` } });
    if (response.ok) return { state: "ok", token };
    return { state: response.status === 401 ? "revoked" : "retry" };
  }
  if (error || !lease?.refresh_token_ciphertext || !lease.refresh_token_iv) return { state: "retry" };

  let status = 0;
  try {
    const refreshToken = await decryptToken(
      { ciphertext: lease.refresh_token_ciphertext, iv: lease.refresh_token_iv },
      key,
      tokenEncryptionContext(athleteId, "refresh"),
    );
    const refreshed = await refreshAccessToken({ clientId, clientSecret }, refreshToken, async (input, init) => {
      const response = await fetcher(input, init);
      status = response.status;
      return response;
    });
    const [access, refresh] = await Promise.all([
      encryptToken(refreshed.access_token, key, tokenEncryptionContext(athleteId, "access")),
      encryptToken(refreshed.refresh_token, key, tokenEncryptionContext(athleteId, "refresh")),
    ]);
    await admin.rpc("complete_strava_token_refresh", {
      p_athlete_id: athleteId,
      p_lock_token: lockToken,
      p_token_version: lease.token_version,
      p_access_token_ciphertext: access.ciphertext,
      p_access_token_iv: access.iv,
      p_refresh_token_ciphertext: refresh.ciphertext,
      p_refresh_token_iv: refresh.iv,
      p_access_token_expires_at: new Date(refreshed.expires_at * 1000).toISOString(),
    });
    return { state: "ok", token: refreshed.access_token };
  } catch {
    await admin.rpc("release_strava_token_refresh", {
      p_athlete_id: athleteId,
      p_lock_token: lockToken,
      p_token_version: lease.token_version,
    });
    return { state: status === 400 || status === 401 ? "revoked" : "retry" };
  }
}

async function removeAthlete(admin: Admin, athleteId: string) {
  const purge = await admin.rpc("delete_strava_data", { p_athlete_id: athleteId, p_reason: "REVOKED" });
  if (purge.error) return false;
  const removed = await admin.rpc("delete_strava_connection", { p_athlete_id: athleteId });
  return !removed.error;
}

/** Returns true when the event needs no further work. */
async function handleEvent(admin: Admin, env: StravaWorkerEnv, event: Event, fetcher: typeof fetch) {
  const { data: connection, error } = await admin
    .from("strava_connections")
    .select("athlete_id")
    .eq("strava_athlete_id", event.owner_id)
    .maybeSingle();
  if (error) return false;
  if (!connection) return true;
  const athleteId = connection.athlete_id;

  if (event.object_type === "athlete") {
    if (!event.revoked) return true;
    const access = await refreshAccess(admin, env, athleteId, fetcher);
    if (access.state === "revoked") return removeAthlete(admin, athleteId);
    return access.state === "ok";
  }
  if (event.aspect_type === "create") return true;

  const { data: activity, error: activityError } = await admin
    .from("activities")
    .select("id")
    .eq("athlete_id", athleteId)
    .eq("source", "STRAVA")
    .eq("external_activity_id", String(event.object_id))
    .maybeSingle();
  if (activityError) return false;
  const { data: confirmed, error: confirmedError } = await admin
    .from("activities")
    .select("id")
    .eq("athlete_id", athleteId)
    .eq("strava_reference_id", String(event.object_id))
    .maybeSingle();
  if (confirmedError) return false;
  if (!activity && !confirmed) return true;

  const access = await refreshAccess(admin, env, athleteId, fetcher);
  if (access.state === "revoked") return removeAthlete(admin, athleteId);
  if (access.state !== "ok") return false;
  const response = await fetcher(`${STRAVA_API_BASE_URL}/activities/${event.object_id}`, {
    headers: { Authorization: `Bearer ${access.token}` },
  });
  // Deleted, or no longer visible to this app.
  if (response.status === 404 || response.status === 403) {
    const copy = await admin.rpc("redact_confirmed_strava_runs", { p_athlete_id: athleteId, p_reference_id: String(event.object_id) });
    if (copy.error) return false;
    return !activity || !(await admin.rpc("redact_strava_activities", { p_ids: [activity.id] })).error;
  }
  if (!response.ok) return false;
  // What the athlete confirmed is theirs; only the cached copy follows edits.
  if (!activity) return true;
  const parsed = stravaSummaryActivitySchema.safeParse(await response.json());
  if (!parsed.success) return false;
  const next = normalizeStravaActivity(parsed.data);
  const update = await admin
    .from("activities")
    .update({
      name: next.name,
      sport_type: next.sport_type,
      started_at: next.started_at,
      distance_m: next.distance_m,
      duration_sec: next.duration_sec,
      average_hr_bpm: next.average_hr_bpm,
      max_hr_bpm: next.max_hr_bpm,
      elevation_gain_m: next.elevation_gain_m,
      raw_data: next.raw_data,
    })
    .eq("id", activity.id);
  // Submitted evidence is immutable (23514); it is still purged after seven days.
  return !update.error || update.error.code === "23514";
}

export async function runStravaMaintenance(
  env: StravaWorkerEnv,
  fetcher: typeof fetch = fetch,
  admin: Admin = createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  }),
) {
  const purge = await admin.rpc("purge_expired_strava_data");
  if (purge.error) console.error("Strava retention purge failed", purge.error.code);

  const { data: events, error } = await admin.from("strava_webhook_events").select("*").order("attempts").order("id").limit(10);
  if (error) {
    console.error("Strava webhook events could not be read", error.code);
    return;
  }
  for (const event of events) {
    const done = await handleEvent(admin, env, event, fetcher).catch(() => false);
    if (done || event.attempts + 1 >= MAX_ATTEMPTS) {
      if (!done) console.error("Strava webhook event abandoned", event.id);
      await admin.from("strava_webhook_events").delete().eq("id", event.id);
    } else {
      await admin.from("strava_webhook_events").update({ attempts: event.attempts + 1 }).eq("id", event.id);
    }
  }
}
