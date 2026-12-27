import { z } from "zod";

import type { Tables } from "@/src/types/database";

export type TrainingPreset = Tables<"training_presets">;

/** Distances an Athlete can target without a catalogued race. */
export const PERSONAL_RACE_DISTANCES = [
  { distanceM: 5000, label: "5K" },
  { distanceM: 10000, label: "10K" },
  { distanceM: 21097, label: "Half marathon (21K)" },
] as const;

export const WEEKDAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 7, label: "Sunday" },
] as const;

export const presetSelectionSchema = z.object({
  presetCode: z.enum(["5K", "10K", "21K"]),
  raceGoalId: z.string().uuid(),
  durationWeeks: z.coerce.number().int().min(8).max(16),
  runDays: z.array(z.coerce.number().int().min(1).max(7)).min(3).max(7)
    .refine((days) => new Set(days).size === days.length),
  longRunDay: z.coerce.number().int().refine((day) => day === 6 || day === 7),
  weeklyDistanceKm: z.coerce.number().positive().max(200),
  recentLongRunKm: z.coerce.number().positive().max(42),
}).refine((value) => value.runDays.includes(value.longRunDay), { path: ["longRunDay"] })
  .refine((value) => value.recentLongRunKm <= value.weeklyDistanceKm, { path: ["recentLongRunKm"] });

export const personalRaceSchema = z.object({
  distanceM: z.coerce.number().int()
    .refine((value) => PERSONAL_RACE_DISTANCES.some((item) => item.distanceM === value)),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

/** Monday the plan starts on, so that its last week holds race day. */
export function presetStartDate(raceDate: string, durationWeeks: number) {
  const race = new Date(`${raceDate}T00:00:00Z`);
  if (Number.isNaN(race.valueOf())) return null;
  const dayFromMonday = (race.getUTCDay() + 6) % 7;
  race.setUTCDate(race.getUTCDate() - dayFromMonday - (durationWeeks - 1) * 7);
  return race.toISOString().slice(0, 10);
}

export function presetForDistance(presets: TrainingPreset[], distanceM: number) {
  return presets.find((preset) => distanceM >= preset.min_distance_m && distanceM <= preset.max_distance_m) ?? null;
}

export function availableDurations(preset: TrainingPreset, raceDate: string, today: string) {
  const durations: number[] = [];
  for (let weeks = preset.min_weeks; weeks <= preset.max_weeks; weeks += 1) {
    const start = presetStartDate(raceDate, weeks);
    if (start !== null && start >= today) durations.push(weeks);
  }
  return durations;
}
