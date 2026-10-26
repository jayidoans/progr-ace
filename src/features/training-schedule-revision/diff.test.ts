import assert from "node:assert/strict";
import test from "node:test";

import { buildScheduleRevisionPreview } from "./diff";
import { parseScheduleRevisionWorkbook } from "./parser";
import { buildScheduleRevisionWorkbook } from "./template";
import type { ExistingRevisionPrescription, ScheduleRevisionWorkbook } from "./types";

const component = {
  sequenceOrder: 1,
  componentType: "EASY" as const,
  targetDistanceM: 6000,
  targetDurationSec: null,
  repetitions: null,
  distancePerRepM: null,
  recoveryDurationSec: null,
  targetPaceMinSecPerKm: null,
  targetPaceMaxSecPerKm: null,
  instruction: "Easy effort",
};

const existing: ExistingRevisionPrescription = {
  id: "61d608ad-83e7-4e20-8a39-aa4c7dfeb30f",
  weekId: "77f608ad-83e7-4e20-8a39-aa4c7dfeb30f",
  weekNumber: 5,
  weekStartDate: "2026-10-26",
  weekEndDate: "2026-11-01",
  planningStatus: "PUBLISHED",
  phase: "Build",
  scheduledDate: "2026-10-27",
  trainingMenu: "EASY",
  title: "Easy Run",
  description: null,
  updatedAt: "2026-10-26T01:00:00.000Z",
  hasClaim: false,
  components: [{ id: "91d608ad-83e7-4e20-8a39-aa4c7dfeb30f", updatedAt: "2026-10-26T01:00:00.000Z", ...component }],
};

function workbook(overrides: Partial<ScheduleRevisionWorkbook["prescriptions"][number]> = {}): ScheduleRevisionWorkbook {
  return {
    templateVersion: 2,
    prescriptions: [{
      operation: "KEEP",
      prescriptionId: existing.id,
      weekNumber: existing.weekNumber,
      scheduledDate: existing.scheduledDate,
      phase: existing.phase,
      session: existing.id,
      trainingMenu: "EASY",
      title: existing.title,
      description: existing.description,
      components: [component],
      ...overrides,
    }],
  };
}

test("revision preview records an explicit future update with its concurrency snapshot", () => {
  const result = buildScheduleRevisionPreview(workbook({ operation: "UPDATE", title: "Recovery Run" }), [existing], "2026-10-27");
  assert.equal(result.errors.length, 0);
  assert.equal(result.operations.length, 1);
  assert.equal(result.operations[0].action, "UPDATE");
  assert.equal(result.operations[0].expected?.prescriptionUpdatedAt, existing.updatedAt);
});

test("revision preview rejects implicit edits made while operation remains KEEP", () => {
  const result = buildScheduleRevisionPreview(workbook({ title: "Recovery Run" }), [existing], "2026-10-27");
  assert.equal(result.operations.length, 0);
  assert.match(result.errors[0], /UPDATE/);
});

test("revision preview locks a claimed session without creating a mutation", () => {
  const result = buildScheduleRevisionPreview(workbook({ operation: "REMOVE" }), [{ ...existing, hasClaim: true }], "2026-10-27");
  assert.equal(result.operations.length, 0);
  assert.equal(result.locked.length, 1);
});

test("revision preview supports a new future session without a database identity", () => {
  const result = buildScheduleRevisionPreview(workbook({
    operation: "ADD",
    prescriptionId: null,
    session: "new-session",
    scheduledDate: "2026-10-29",
    title: "Tempo Run",
  }), [existing], "2026-10-27");
  assert.equal(result.errors.length, 0);
  assert.deepEqual(result.operations.map((item) => item.action), ["ADD"]);
});

test("revision preview rejects a forged prescription identity", () => {
  const result = buildScheduleRevisionPreview(workbook({ prescriptionId: "a1d608ad-83e7-4e20-8a39-aa4c7dfeb30f", operation: "UPDATE" }), [existing], "2026-10-27");
  assert.equal(result.operations.length, 0);
  assert.match(result.errors[0], /does not belong/);
});

test("revision preview rejects phase changes to an existing week", () => {
  const result = buildScheduleRevisionPreview(workbook({ operation: "UPDATE", phase: "Peak" }), [existing], "2026-10-27");
  assert.equal(result.operations.length, 0);
  assert.match(result.errors[0], /phase/);
});

test("exported revision workbook round-trips through the strict revision parser", async () => {
  const buffer = await buildScheduleRevisionWorkbook({
    programName: "Marathon",
    effectiveDate: "2026-10-27",
    prescriptions: [existing],
  });
  const parsed = await parseScheduleRevisionWorkbook(buffer);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.workbook?.prescriptions.length, 1);
  assert.equal(parsed.workbook?.prescriptions[0].prescriptionId, existing.id);
  assert.equal(parsed.workbook?.prescriptions[0].operation, "KEEP");
});
