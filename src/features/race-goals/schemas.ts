import { z } from "zod";

const uuidSchema = z.string().uuid();

const optionalNotesSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z.string().trim().max(2000).nullable(),
);

// Blank or all-zero fields mean the Athlete has no time goal.
const targetFinishTimeSchema = z.number().int().positive().max(3599999).nullable();

export function parseTargetFinishTime(formData: FormData) {
  const [hours, minutes, seconds] = ["targetFinishHours", "targetFinishMinutes", "targetFinishSeconds"]
    .map((name) => String(formData.get(name) ?? "").trim());
  const parts = z.tuple([
    z.string().regex(/^\d{0,3}$/),
    z.string().regex(/^(?:[0-5]?\d)?$/),
    z.string().regex(/^(?:[0-5]?\d)?$/),
  ]).safeParse([hours, minutes, seconds]);
  if (!parts.success) return { success: false as const };
  const total = Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
  return targetFinishTimeSchema.safeParse(total === 0 ? null : total);
}

export const createRaceSchema = z.object({
  name: z.string().trim().min(2).max(160),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const parsedDate = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(parsedDate.valueOf()) && parsedDate.toISOString().slice(0, 10) === value;
    }),
  location: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string().trim().max(160).nullable(),
  ),
  distanceKm: z
    .string()
    .trim()
    .regex(/^\d+(?:\.\d{1,4})?$/)
    .transform((value) => Math.round(Number(value) * 1000))
    .pipe(z.number().int().positive().max(1_000_000)),
});

export const setActiveRaceGoalSchema = z.object({
  raceId: uuidSchema,
  targetFinishTimeSec: targetFinishTimeSchema,
  notes: optionalNotesSchema,
});

export const updateActiveRaceGoalSchema = z.object({
  goalId: uuidSchema,
  targetFinishTimeSec: targetFinishTimeSchema,
  notes: optionalNotesSchema,
});

export const closeRaceGoalSchema = z.object({
  goalId: uuidSchema,
  status: z.literal("CANCELLED"),
});

export const completeCoachedRaceGoalSchema = z.object({
  goalId: uuidSchema,
  athleteId: uuidSchema,
});
