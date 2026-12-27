import assert from "node:assert/strict";
import test from "node:test";

import {
  availableDurations,
  presetForDistance,
  presetSelectionSchema,
  presetStartDate,
  type TrainingPreset,
} from "./preset";

const preset = { code: "5K", min_distance_m: 4900, max_distance_m: 5100, min_weeks: 8, max_weeks: 12 } as TrainingPreset;

test("a plan starts on the Monday that puts race day in its last week", () => {
  assert.equal(presetStartDate("2027-04-17", 12), "2027-01-25");
  assert.equal(presetStartDate("2027-04-17", 8), "2027-02-22");
});

test("presets are matched by race distance", () => {
  assert.equal(presetForDistance([preset], 5000)?.code, "5K");
  assert.equal(presetForDistance([preset], 10000), null);
});

test("only lengths that still fit before race day are offered", () => {
  assert.deepEqual(availableDurations(preset, "2027-04-17", "2027-02-08"), [8, 9, 10]);
  assert.deepEqual(availableDurations(preset, "2027-04-17", "2027-03-01"), []);
});

test("selection needs three days and a weekend long run among them", () => {
  const input = {
    presetCode: "5K", raceGoalId: "a2300000-0000-4000-8000-000000000001", durationWeeks: "10",
    runDays: ["2", "4", "7"], longRunDay: "7", weeklyDistanceKm: "15", recentLongRunKm: "5",
  };
  assert.equal(presetSelectionSchema.safeParse(input).success, true);
  assert.equal(presetSelectionSchema.safeParse({ ...input, runDays: ["4", "7"] }).success, false);
  assert.equal(presetSelectionSchema.safeParse({ ...input, longRunDay: "6" }).success, false);
  assert.equal(presetSelectionSchema.safeParse({ ...input, runDays: ["2", "4", "5"], longRunDay: "5" }).success, false);
  assert.equal(presetSelectionSchema.safeParse({ ...input, recentLongRunKm: "16" }).success, false);
});
