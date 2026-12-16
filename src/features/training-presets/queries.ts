import "server-only";

import { requireAuthenticatedSession } from "@/src/features/auth/session";
import { getApplicationToday } from "@/src/features/demo/server";
import { HALF_MARATHON_DURATIONS, isHalfMarathonGoalEligible } from "./half-marathon";

export async function getHalfMarathonPresetData(isAuthor: boolean) {
  const { supabase, user } = await requireAuthenticatedSession("/dashboard/training");
  if (isAuthor) {
    return { goal: null, availableWeeks: [] as number[], selectedProgramId: null };
  }

  const [goalResult, selectionResult] = await Promise.all([
    supabase.from("athlete_race_goals")
      .select("id, status, race:races (name, event_date, distance_m)")
      .eq("athlete_id", user.id).eq("status", "ACTIVE").maybeSingle(),
    supabase.from("half_marathon_preset_requests")
      .select("race_goal_id, program_id")
      .eq("athlete_id", user.id).eq("status", "SELECTED")
      .order("created_at", { ascending: false }).limit(50),
  ]);
  if (goalResult.error || selectionResult.error) throw new Error("Unable to load 21K preset choices.");
  const goal = goalResult.data;
  return {
    goal,
    availableWeeks: goal
      ? HALF_MARATHON_DURATIONS.filter((weeks) => isHalfMarathonGoalEligible(goal, getApplicationToday(), weeks))
      : [] as number[],
    selectedProgramId: selectionResult.data.find((item) => item.race_goal_id === goal?.id)?.program_id ?? null,
  };
}
