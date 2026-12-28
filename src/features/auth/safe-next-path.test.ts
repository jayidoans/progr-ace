import assert from "node:assert/strict";
import { test } from "node:test";

import { authFeedback } from "./feedback";
import { safeNextPath } from "./safe-next-path";

test("keeps same-origin paths", () => {
  assert.equal(safeNextPath("/dashboard/training?week=2"), "/dashboard/training?week=2");
  assert.equal(safeNextPath("/api/strava/connect"), "/api/strava/connect");
});

test("rejects every way of leaving the site", () => {
  for (const value of [
    "https://evil.example", "//evil.example", "/\t/evil.example", "/\n/evil.example",
    "/\\evil.example", "/.//evil.example", "/..//evil.example", "/%2e//evil.example",
    "dashboard", "", null, undefined,
  ]) {
    assert.equal(safeNextPath(value), "/dashboard", JSON.stringify(value));
  }
});

test("login screens never show text that the app did not write", () => {
  assert.equal(authFeedback("Invalid email or password.", "error"), "Invalid email or password.");
  assert.equal(authFeedback("Call 0800 to unlock your account", "error"), "Something went wrong. Please try again.");
  assert.equal(authFeedback("Call 0800 to unlock your account", "message"), null);
  assert.equal(authFeedback(undefined, "error"), null);
});
