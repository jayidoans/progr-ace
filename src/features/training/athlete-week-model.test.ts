import assert from "node:assert/strict";
import { test } from "node:test";

import { pickFocusSession, pickLatestResult, weekDates } from "./athlete-week-model";

const session = (date: string, state: string) => ({ date, state });

test("yesterday's unlogged session comes before a future one", () => {
  const sessions = [session("2027-01-07", "UPCOMING"), session("2027-01-04", "MISSED")];
  assert.equal(pickFocusSession(sessions, "2027-01-05")?.date, "2027-01-04");
});

test("today's scored session stays in focus", () => {
  const sessions = [session("2027-01-05", "VERIFIED"), session("2027-01-07", "UPCOMING")];
  assert.equal(pickFocusSession(sessions, "2027-01-05")?.date, "2027-01-05");
});

test("a rest day points to the next session and ignores old misses", () => {
  const sessions = [session("2027-01-02", "MISSED"), session("2027-01-09", "UPCOMING")];
  assert.equal(pickFocusSession(sessions, "2027-01-06")?.date, "2027-01-09");
});

test("nothing left returns null", () => {
  assert.equal(pickFocusSession([session("2027-01-01", "VERIFIED")], "2027-02-01"), null);
});

test("a week has seven consecutive dates across a month boundary", () => {
  assert.deepEqual(weekDates("2027-01-29").slice(2, 4), ["2027-01-31", "2027-02-01"]);
});

test("the latest result is recent, scored, and not already in focus", () => {
  const sessions = [
    session("2026-12-20", "VERIFIED"),
    session("2027-01-02", "PARTIAL"),
    session("2027-01-05", "VERIFIED"),
  ];
  assert.equal(pickLatestResult(sessions, "2027-01-05", sessions[2])?.date, "2027-01-02");
  assert.equal(pickLatestResult(sessions.slice(0, 1), "2027-01-05", null), null);
});
