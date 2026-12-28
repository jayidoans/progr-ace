import "server-only";

import { requireAuthenticatedSession } from "@/src/features/auth/session";
import { getApplicationToday } from "@/src/features/demo/server";
import { weeklyRunningHistory, type RunningWeek } from "@/src/features/dashboard/weekly-stats";

const HISTORY_WEEKS = 6;

export type StravaWeeklyProgress = {
  connected: boolean;
  lastSuccessfulSyncAt: string | null;
  /** Oldest first; the last entry is the current week. */
  weeks: RunningWeek[];
};

export async function getStravaWeeklyProgress(today = getApplicationToday()): Promise<StravaWeeklyProgress> {
  const { supabase, user } = await requireAuthenticatedSession();
  const since = weeklyRunningHistory([], today, HISTORY_WEEKS)[0].startDate;
  const [connection, activities] = await Promise.all([
    supabase.from("strava_connections").select("last_successful_sync_at").eq("athlete_id", user.id).maybeSingle(),
    supabase
      .from("activities")
      .select("distance_m, duration_sec, sport_type, started_at")
      .eq("athlete_id", user.id)
      .eq("source", "STRAVA")
      .gte("started_at", `${since}T00:00:00+07:00`),
  ]);
  if (connection.error || activities.error) throw new Error("Unable to load your Strava progress.");

  return {
    connected: Boolean(connection.data),
    lastSuccessfulSyncAt: connection.data?.last_successful_sync_at ?? null,
    weeks: weeklyRunningHistory(activities.data, today, HISTORY_WEEKS),
  };
}
