import { z } from "zod";

export const HALF_MARATHON_DISTANCE_MIN_M = 20_900;
export const HALF_MARATHON_DISTANCE_MAX_M = 21_200;
export const HALF_MARATHON_DURATIONS = [12, 14, 16] as const;

export const halfMarathonSelectionSchema = z.object({
  raceGoalId: z.string().uuid(),
  durationWeeks: z.coerce.number().int().refine((value) => HALF_MARATHON_DURATIONS.some((weeks) => weeks === value)),
  runningDays: z.coerce.number().int().min(3).max(5),
  longRunDay: z.coerce.number().int().min(1).max(7),
  weeklyDistanceKm: z.coerce.number().min(20).max(200),
  recentLongRunKm: z.coerce.number().min(8).max(42),
}).refine((value) => value.recentLongRunKm <= value.weeklyDistanceKm
  && (value.runningDays < 5 || value.weeklyDistanceKm >= 25));

export function halfMarathonStartDate(raceDate: string, durationWeeks = 12) {
  const race = new Date(`${raceDate}T00:00:00Z`);
  if (Number.isNaN(race.valueOf())) return null;
  const dayFromMonday = (race.getUTCDay() + 6) % 7;
  race.setUTCDate(race.getUTCDate() - dayFromMonday - (durationWeeks - 1) * 7);
  return race.toISOString().slice(0, 10);
}

export function isHalfMarathonGoalEligible(
  goal: { status: string; race: { distance_m: number; event_date: string } },
  today: string,
  durationWeeks = 12,
) {
  const start = halfMarathonStartDate(goal.race.event_date, durationWeeks);
  return goal.status === "ACTIVE"
    && goal.race.distance_m >= HALF_MARATHON_DISTANCE_MIN_M
    && goal.race.distance_m <= HALF_MARATHON_DISTANCE_MAX_M
    && start !== null && start >= today;
}
