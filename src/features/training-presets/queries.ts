import "server-only";

import { requireAuthenticatedSession } from "@/src/features/auth/session";
import { getApplicationToday } from "@/src/features/demo/server";
import { availableDurations, presetForDistance } from "./preset";

export async function getTrainingPresetData(isAuthor: boolean) {
  if (isAuthor) return null;
  const { supabase, user } = await requireAuthenticatedSession("/dashboard/training");
  const today = getApplicationToday();

  const [presetsResult, goalResult, racesResult] = await Promise.all([
    supabase.from("training_presets").select("*").order("sort_order"),
    supabase.from("athlete_race_goals")
      .select("id, race:races (name, event_date, distance_m)")
      .eq("athlete_id", user.id).eq("status", "ACTIVE").maybeSingle(),
    supabase.from("races")
      .select("id, name, event_date, distance_m")
      .eq("is_personal", false).gt("event_date", today)
      .order("event_date").limit(100),
  ]);
  if (presetsResult.error || goalResult.error || racesResult.error) {
    throw new Error("Unable to load training presets.");
  }

  const presets = presetsResult.data;
  const goal = goalResult.data;
  const preset = goal ? presetForDistance(presets, goal.race.distance_m) : null;
  return {
    presets,
    today,
    goal,
    preset,
    durations: goal && preset ? availableDurations(preset, goal.race.event_date, today) : [],
    races: racesResult.data.filter((race) => {
      const match = presetForDistance(presets, race.distance_m);
      return match !== null && availableDurations(match, race.event_date, today).length > 0;
    }),
  };
}

export type TrainingPresetData = NonNullable<Awaited<ReturnType<typeof getTrainingPresetData>>>;
