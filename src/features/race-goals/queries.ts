import "server-only";

import { requireAuthenticatedSession } from "@/src/features/auth/session";
import { getRaceResultsForGoals } from "@/src/features/race-results/queries";
import type { Tables } from "@/src/types/database";

export type Race = Tables<"races">;
export type RaceGoal = Tables<"athlete_race_goals">;
export type RaceGoalWithRace = RaceGoal & { race: Race };

const goalWithRaceSelection = `
  id,
  athlete_id,
  race_id,
  target_finish_time_sec,
  status,
  notes,
  completed_at,
  completed_by,
  created_at,
  updated_at,
  race:races (
    id,
    name,
    event_date,
    location,
    distance_m,
    is_personal,
    created_by,
    created_at,
    updated_at
  )
`;

export async function getActiveRaceGoal(): Promise<RaceGoalWithRace | null> {
  const { supabase, user } = await requireAuthenticatedSession();
  const { data, error } = await supabase
    .from("athlete_race_goals")
    .select(goalWithRaceSelection)
    .eq("athlete_id", user.id)
    .eq("status", "ACTIVE")
    .maybeSingle();

  if (error) {
    throw new Error("Unable to load the active race goal.");
  }

  return data;
}

export async function getRaceGoalPageData() {
  const { supabase, user } = await requireAuthenticatedSession();

  const [racesResult, activeResult, historyResult, adminRoleResult, coachRoleResult] = await Promise.all([
    supabase.from("races").select("*").or(`is_personal.eq.false,created_by.eq.${user.id}`).order("event_date", { ascending: true }),
    supabase
      .from("athlete_race_goals")
      .select(goalWithRaceSelection)
      .eq("athlete_id", user.id)
      .eq("status", "ACTIVE")
      .maybeSingle(),
    supabase
      .from("athlete_race_goals")
      .select(goalWithRaceSelection)
      .eq("athlete_id", user.id)
      .in("status", ["COMPLETED", "CANCELLED"])
      .order("updated_at", { ascending: false }),
    supabase.rpc("has_role", { p_role_code: "ADMIN" }),
    supabase.rpc("has_role", { p_role_code: "COACH" }),
  ]);

  if (
    racesResult.error
    || activeResult.error
    || historyResult.error
    || adminRoleResult.error
    || coachRoleResult.error
  ) {
    throw new Error("Unable to load race goal information.");
  }

  const goals = [activeResult.data, ...historyResult.data].filter(
    (goal): goal is NonNullable<typeof goal> => goal !== null,
  );
  const raceResults = await getRaceResultsForGoals(goals.map((goal) => goal.id));
  let hasOwnPreset = false;
  if (activeResult.data) {
    const presetResult = await supabase.from("training_programs").select("id")
      .eq("race_goal_id", activeResult.data.id).eq("status", "PUBLISHED")
      .eq("evaluation_mode", "AUTOMATIC").limit(1);
    if (presetResult.error) throw new Error("Unable to load race goal information.");
    hasOwnPreset = presetResult.data.length > 0;
  }
  return {
    hasOwnPreset,
    races: racesResult.data,
    activeGoal: activeResult.data,
    history: historyResult.data,
    raceResults,
    canManageRaces: Boolean(adminRoleResult.data || coachRoleResult.data),
  };
}
