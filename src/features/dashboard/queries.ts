import "server-only";

import { requireAuthenticatedSession } from "@/src/features/auth/session";
import { getApplicationToday } from "@/src/features/demo/server";
import { weeklyRunningHistory, type RunningWeek } from "@/src/features/dashboard/weekly-stats";

export type StravaWeeklyProgress = {
  connected: boolean;
  lastSuccessfulSyncAt: string | null;
  week: RunningWeek;
  /** This week's runs, newest first. Older Strava Data is not kept. */
  runs: { id: string; name: string; started_at: string; distance_m: number | null; source: string; external_activity_id: string | null; raw_data: unknown; saved: boolean }[];
};

export async function getStravaWeeklyProgress(today = getApplicationToday()): Promise<StravaWeeklyProgress> {
  const { supabase, user } = await requireAuthenticatedSession();
  const since = weeklyRunningHistory([], today, 1)[0].startDate;
  const [connection, activities, confirmed] = await Promise.all([
    supabase.from("strava_connections").select("last_successful_sync_at").eq("athlete_id", user.id).maybeSingle(),
    supabase
      .from("activities")
      .select("id, name, distance_m, duration_sec, sport_type, started_at, source, external_activity_id, raw_data")
      .eq("athlete_id", user.id)
      .eq("source", "STRAVA")
      .is("strava_redacted_at", null)
      .gte("started_at", `${since}T00:00:00+07:00`)
      .order("started_at", { ascending: false }),
    supabase.from("activities").select("strava_reference_id").eq("athlete_id", user.id).not("strava_reference_id", "is", null),
  ]);
  if (connection.error || activities.error || confirmed.error) throw new Error("Unable to load your Strava progress.");

  const saved = new Set(confirmed.data.map((activity) => activity.strava_reference_id));

  return {
    connected: Boolean(connection.data),
    lastSuccessfulSyncAt: connection.data?.last_successful_sync_at ?? null,
    week: weeklyRunningHistory(activities.data, today, 1)[0],
    runs: activities.data
      .filter((activity) => activity.sport_type === "RUNNING")
      .map((activity) => ({ ...activity, saved: saved.has(activity.external_activity_id) })),
  };
}
