import type { NormalizedComponent } from "@/src/features/training-import/types";
import type {
  ExistingRevisionPrescription,
  RevisionOperation,
  RevisionPreview,
  ScheduleRevisionPrescription,
  ScheduleRevisionWorkbook,
} from "./types";

function sameComponents(left: NormalizedComponent[], right: NormalizedComponent[]) {
  return JSON.stringify(left.map(({ sequenceOrder, ...component }) => ({ sequenceOrder, ...component })))
    === JSON.stringify(right.map(({ sequenceOrder, ...component }) => ({ sequenceOrder, ...component })));
}

function samePrescription(existing: ExistingRevisionPrescription, incoming: ScheduleRevisionPrescription) {
  return existing.weekNumber === incoming.weekNumber
    && existing.phase === incoming.phase
    && existing.scheduledDate === incoming.scheduledDate
    && existing.trainingMenu === incoming.trainingMenu
    && existing.title === incoming.title
    && existing.description === incoming.description
    && sameComponents(existing.components, incoming.components);
}

function operationFor(incoming: ScheduleRevisionPrescription, existing: ExistingRevisionPrescription | undefined): RevisionOperation {
  return {
    action: incoming.operation === "REMOVE" ? "REMOVE" : incoming.operation === "ADD" ? "ADD" : "UPDATE",
    prescriptionId: incoming.prescriptionId,
    weekNumber: incoming.weekNumber,
    scheduledDate: incoming.scheduledDate,
    phase: incoming.phase,
    trainingMenu: incoming.trainingMenu,
    title: incoming.title,
    description: incoming.description,
    components: incoming.components,
    expected: existing ? {
      prescriptionUpdatedAt: existing.updatedAt,
      components: existing.components.map(({ id, updatedAt }) => ({ id, updatedAt })),
    } : null,
  };
}

export function buildScheduleRevisionPreview(
  workbook: ScheduleRevisionWorkbook,
  existing: ExistingRevisionPrescription[],
  effectiveDate: string,
): RevisionPreview {
  const byId = new Map(existing.map((prescription) => [prescription.id, prescription]));
  const seen = new Set<string>();
  const preview: RevisionPreview = { operations: [], locked: [], unchanged: 0, errors: [] };

  for (const incoming of workbook.prescriptions) {
    if (incoming.scheduledDate < effectiveDate) {
      preview.errors.push(`${incoming.title}: the scheduled date is before the selected revision date.`);
      continue;
    }
    if (incoming.operation === "ADD") {
      if (incoming.prescriptionId) preview.errors.push(`${incoming.title}: ADD rows cannot include a Prescription ID.`);
      else preview.operations.push(operationFor(incoming, undefined));
      continue;
    }
    if (!incoming.prescriptionId) {
      preview.errors.push(`${incoming.title}: ${incoming.operation} requires a Prescription ID from the exported workbook.`);
      continue;
    }
    if (seen.has(incoming.prescriptionId)) {
      preview.errors.push(`${incoming.title}: a Prescription ID may appear only once in a revision.`);
      continue;
    }
    seen.add(incoming.prescriptionId);
    const current = byId.get(incoming.prescriptionId);
    if (!current) {
      preview.errors.push(`${incoming.title}: the Prescription ID does not belong to this program.`);
      continue;
    }
    if (current.phase !== incoming.phase) {
      preview.errors.push(`${incoming.title}: changing the phase of an existing program week is not supported in a batch revision.`);
      continue;
    }
    if (current.hasClaim) {
      preview.locked.push({ prescriptionId: current.id, title: current.title, reason: "This session already has a Claim." });
      continue;
    }
    if (current.scheduledDate < effectiveDate) {
      preview.locked.push({ prescriptionId: current.id, title: current.title, reason: "Past sessions are locked." });
      continue;
    }
    if (incoming.operation === "KEEP") {
      if (!samePrescription(current, incoming)) preview.errors.push(`${incoming.title}: edit the Operation to UPDATE before changing a session.`);
      else preview.unchanged += 1;
      continue;
    }
    if (incoming.operation === "UPDATE" && current.weekNumber !== incoming.weekNumber) {
      preview.errors.push(`${incoming.title}: moving a session to another week is not supported in a batch revision.`);
      continue;
    }
    preview.operations.push(operationFor(incoming, current));
  }

  return preview;
}
