import "server-only";

import { requireAuthenticatedSession } from "@/src/features/auth/session";
import { getApplicationToday } from "@/src/features/demo/server";
import { HALF_MARATHON_DURATIONS, isHalfMarathonGoalEligible } from "./half-marathon";

const selection = `
  id, race_goal_id, athlete_id, duration_weeks, running_days, long_run_day,
  weekly_distance_m, recent_long_run_m, status, program_id, created_at,
  race_goal:athlete_race_goals!half_marathon_preset_requests_race_goal_id_fkey (
    id, athlete_id,
    athlete:profiles!athlete_race_goals_athlete_id_fkey (full_name),
    race:races (name, event_date, distance_m)
  )
`;

export async function getHalfMarathonPresetData(isAuthor: boolean) {
  const { supabase, user } = await requireAuthenticatedSession("/dashboard/training");
  const requestsQuery = supabase.from("half_marathon_preset_requests")
    .select(selection)
    .order("created_at", { ascending: false })
    .limit(50);

  if (isAuthor) {
    const { data, error } = await requestsQuery.eq("status", "PENDING");
    if (error) throw new Error("Unable to load preset requests.");
    return { goal: null, availableWeeks: [] as number[], requests: data };
  }

  const [goalResult, requestsResult] = await Promise.all([
    supabase.from("athlete_race_goals")
      .select("id, status, race:races (name, event_date, distance_m)")
      .eq("athlete_id", user.id).eq("status", "ACTIVE").maybeSingle(),
    requestsQuery.eq("athlete_id", user.id),
  ]);
  if (goalResult.error || requestsResult.error) throw new Error("Unable to load preset requests.");
  const goal = goalResult.data;
  return {
    goal,
    availableWeeks: goal
      ? HALF_MARATHON_DURATIONS.filter((weeks) => isHalfMarathonGoalEligible(goal, getApplicationToday(), weeks))
      : [] as number[],
    requests: requestsResult.data,
  };
}
