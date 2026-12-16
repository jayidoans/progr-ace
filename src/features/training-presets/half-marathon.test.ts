import assert from "node:assert/strict";
import test from "node:test";

import { halfMarathonSelectionSchema, halfMarathonStartDate, isHalfMarathonGoalEligible } from "./half-marathon";

test("21K start date uses 12, 14, or 16 calendar weeks ending in race week", () => {
  assert.equal(halfMarathonStartDate("2027-04-17", 12), "2027-01-25");
  assert.equal(halfMarathonStartDate("2027-04-17", 14), "2027-01-11");
  assert.equal(halfMarathonStartDate("2027-04-17", 16), "2026-12-28");
});

test("21K eligibility checks distance, active goal and preparation window", () => {
  const goal = { status: "ACTIVE", race: { distance_m: 21097, event_date: "2027-04-17" } };
  assert.equal(isHalfMarathonGoalEligible(goal, "2027-01-25", 12), true);
  assert.equal(isHalfMarathonGoalEligible(goal, "2027-01-26", 12), false);
  assert.equal(isHalfMarathonGoalEligible({ ...goal, status: "CANCELLED" }, "2027-01-01"), false);
  assert.equal(isHalfMarathonGoalEligible({ ...goal, race: { ...goal.race, distance_m: 10000 } }, "2027-01-01"), false);
});

test("21K selection rejects unsupported lengths and insufficient running base", () => {
  const input = { raceGoalId: "a2300000-0000-4000-8000-000000000001", durationWeeks: "12", runningDays: "3", longRunDay: "7", weeklyDistanceKm: "25", recentLongRunKm: "8" };
  assert.equal(halfMarathonSelectionSchema.safeParse(input).success, true);
  assert.equal(halfMarathonSelectionSchema.safeParse({ ...input, durationWeeks: "8" }).success, false);
  assert.equal(halfMarathonSelectionSchema.safeParse({ ...input, weeklyDistanceKm: "10" }).success, false);
  assert.equal(halfMarathonSelectionSchema.safeParse({ ...input, recentLongRunKm: "26" }).success, false);
  assert.equal(halfMarathonSelectionSchema.safeParse({ ...input, runningDays: "5", weeklyDistanceKm: "24" }).success, false);
});
