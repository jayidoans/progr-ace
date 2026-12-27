import assert from "node:assert/strict";
import test from "node:test";

import { parseTargetFinishTime } from "./schemas";

function form(hours: string, minutes: string, seconds: string) {
  const data = new FormData();
  data.set("targetFinishHours", hours);
  data.set("targetFinishMinutes", minutes);
  data.set("targetFinishSeconds", seconds);
  return data;
}

test("single-digit minutes and seconds are accepted", () => {
  assert.deepEqual(parseTargetFinishTime(form("2", "0", "5")), { success: true, data: 7205 });
});

test("blank or zero target means no time goal", () => {
  assert.deepEqual(parseTargetFinishTime(form("", "", "")), { success: true, data: null });
  assert.deepEqual(parseTargetFinishTime(form("0", "0", "0")), { success: true, data: null });
});

test("out-of-range values are rejected", () => {
  assert.equal(parseTargetFinishTime(form("1", "60", "0")).success, false);
  assert.equal(parseTargetFinishTime(form("x", "1", "0")).success, false);
});
