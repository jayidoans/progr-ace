import { z } from "zod";

import {
  ACTIVITY_SPORT_TYPES,
  kilometersToMeters,
  localDateTimeToIso,
  parseDuration,
} from "@/src/features/activities/format";

const optionalInteger = (maximum: number) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.coerce.number().int().positive().max(maximum).nullable(),
  );

const optionalRpe = optionalInteger(10);
const optionalNotes = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z.string().trim().max(4000).nullable(),
);

export const activityIdSchema = z.string().uuid();

export const stravaActivityContextSchema = z.object({
  activityId: activityIdSchema,
  rpe: optionalRpe,
  notes: optionalNotes,
});

const requiredRpe = z.coerce.number().int().min(1).max(10);
const distanceField = z.string().transform(kilometersToMeters);
const durationField = z.string().transform(parseDuration);

/** A run confirmed from Strava, or typed again after its data was removed. */
export const runNumbersSchema = z.object({
  activityId: activityIdSchema,
  distanceKm: distanceField.pipe(z.number().int().min(1).max(1_000_000)),
  duration: durationField.pipe(z.number().int().min(1).max(604_800)),
  rpe: requiredRpe,
  notes: optionalNotes,
});

export const activityFormSchema = z
  .object({
    name: z.string().trim().min(2).max(160),
    sportType: z.enum(ACTIVITY_SPORT_TYPES),
    startedAt: z.string(),
    timezoneOffsetMinutes: z.coerce.number().int().min(-840).max(840),
    distanceKm: distanceField.pipe(z.number().int().min(0).max(1_000_000).nullable()),
    duration: durationField.pipe(z.number().int().min(0).max(604_800).nullable()),
    rpe: requiredRpe,
    notes: optionalNotes,
  })
  .transform((data, context) => {
    const startedAtIso = localDateTimeToIso(data.startedAt, data.timezoneOffsetMinutes);
    if (!startedAtIso) {
      context.addIssue({ code: "custom", path: ["startedAt"], message: "Invalid activity date." });
      return z.NEVER;
    }
    if (data.sportType === "RUNNING" && !(data.distanceKm && data.duration)) {
      context.addIssue({
        code: "custom",
        path: ["distanceKm"],
        message: "A run needs a distance and a duration.",
      });
    }
    return { ...data, startedAtIso };
  });
