import ExcelJS from "exceljs";

import { TRAINING_MENUS, WORKOUT_TYPES } from "@/src/features/training-import/template";
import type { ImportIssue, NormalizedComponent, TrainingMenu, WorkoutType } from "@/src/features/training-import/types";
import {
  SCHEDULE_REVISION_HEADERS,
  SCHEDULE_REVISION_INSTRUCTIONS_SHEET,
  SCHEDULE_REVISION_SHEET,
  SCHEDULE_REVISION_TEMPLATE_VERSION,
  type ScheduleRevisionOperation,
  type ScheduleRevisionPrescription,
  type ScheduleRevisionWorkbook,
} from "./types";

type CellValue = ExcelJS.CellValue;
type RevisionParseResult = { workbook: ScheduleRevisionWorkbook | null; errors: ImportIssue[] };

function text(value: CellValue) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value).trim();
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object" && "richText" in value) return value.richText.map((part) => part.text).join("").trim();
  return "";
}

function isFormula(value: CellValue) {
  return Boolean(value && typeof value === "object" && "formula" in value);
}

function requiredText(value: CellValue, label: string, row: number, max: number) {
  const result = text(value);
  if (!result || result.length > max) throw new Error(`${label} is required and must contain at most ${max} characters at row ${row}.`);
  return result;
}

function optionalText(value: CellValue, label: string, row: number, max: number) {
  const result = text(value);
  if (result.length > max) throw new Error(`${label} must contain at most ${max} characters at row ${row}.`);
  return result || null;
}

function positiveInteger(value: CellValue, label: string, row: number, required = false) {
  const raw = text(value);
  if (!raw && !required) return null;
  const number = Number(raw);
  if (!Number.isInteger(number) || number <= 0 || number > 1_000_000) throw new Error(`${label} must be a positive whole number at row ${row}.`);
  return number;
}

function date(value: CellValue, row: number) {
  const raw = text(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error(`Date must use YYYY-MM-DD at row ${row}.`);
  const parsed = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== raw) throw new Error(`Date is invalid at row ${row}.`);
  return raw;
}

function duration(value: CellValue, label: string, row: number) {
  const raw = text(value).toLowerCase();
  if (!raw) return null;
  if (/^\d+$/.test(raw) && Number(raw) > 0) return Number(raw);
  const clock = raw.match(/^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/);
  if (clock) return clock[3] ? Number(clock[1]) * 3600 + Number(clock[2]) * 60 + Number(clock[3]) : Number(clock[1]) * 60 + Number(clock[2]);
  const minutes = raw.match(/^(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes|')$/);
  if (minutes) return Math.round(Number(minutes[1]) * 60);
  const seconds = raw.match(/^(\d+)\s*(?:sec|secs|second|seconds|s)$/);
  if (seconds && Number(seconds[1]) > 0) return Number(seconds[1]);
  throw new Error(`${label} must use seconds, HH:MM:SS, MM:SS, or a minute suffix at row ${row}.`);
}

function distance(value: CellValue, label: string, row: number) {
  const raw = text(value).toLowerCase().replace(/,/g, "");
  if (!raw) return null;
  const match = raw.match(/^(\d+(?:\.\d+)?)\s*(km|m)?$/);
  if (!match) throw new Error(`${label} must use metres or kilometres at row ${row}.`);
  const metres = Math.round(Number(match[1]) * (match[2] === "km" ? 1000 : 1));
  if (!Number.isInteger(metres) || metres <= 0 || metres > 1_000_000) throw new Error(`${label} must be a positive whole-meter value at row ${row}.`);
  return metres;
}

function pace(value: CellValue, label: string, row: number) {
  const raw = text(value).toLowerCase().replace(/\s*\/\s*km$/, "");
  if (!raw) return null;
  if (/^\d+$/.test(raw) && Number(raw) > 0) return Number(raw);
  const match = raw.match(/^(\d{1,2}):([0-5]\d)$/);
  if (!match) throw new Error(`${label} must use MM:SS per kilometer at row ${row}.`);
  return Number(match[1]) * 60 + Number(match[2]);
}

function component(values: CellValue[], row: number): NormalizedComponent {
  const componentType = requiredText(values[10], "Workout Type", row, 40).toUpperCase();
  if (!WORKOUT_TYPES.includes(componentType as WorkoutType)) throw new Error(`Unknown Workout Type at row ${row}.`);
  const result: NormalizedComponent = {
    sequenceOrder: positiveInteger(values[9], "Component Order", row, true)!,
    componentType: componentType as WorkoutType,
    targetDistanceM: distance(values[11], "Target Distance", row),
    targetDurationSec: duration(values[12], "Target Duration", row),
    repetitions: positiveInteger(values[13], "Repetitions", row),
    distancePerRepM: distance(values[14], "Distance Per Rep", row),
    recoveryDurationSec: duration(values[15], "Recovery", row),
    targetPaceMinSecPerKm: pace(values[16], "Target Pace Min", row),
    targetPaceMaxSecPerKm: pace(values[17], "Target Pace Max", row),
    instruction: optionalText(values[18], "Instruction", row, 2000),
  };
  if (Object.entries(result).filter(([key]) => key !== "sequenceOrder" && key !== "componentType").every(([, value]) => value === null)) {
    throw new Error(`Workout component has no structured target or instruction at row ${row}.`);
  }
  if (result.targetPaceMinSecPerKm && result.targetPaceMaxSecPerKm && result.targetPaceMinSecPerKm > result.targetPaceMaxSecPerKm) {
    throw new Error(`Target Pace Min must not exceed Target Pace Max at row ${row}.`);
  }
  return result;
}

export async function parseScheduleRevisionWorkbook(buffer: Buffer): Promise<RevisionParseResult> {
  const errors: ImportIssue[] = [];
  const excel = new ExcelJS.Workbook();
  try {
    await excel.xlsx.load(Uint8Array.from(buffer).buffer);
  } catch {
    return { workbook: null, errors: [{ level: "ERROR", message: "The XLSX workbook could not be opened." }] };
  }
  if (excel.worksheets.length !== 2 || !excel.getWorksheet(SCHEDULE_REVISION_SHEET) || !excel.getWorksheet(SCHEDULE_REVISION_INSTRUCTIONS_SHEET)) {
    return { workbook: null, errors: [{ level: "ERROR", message: "The workbook must contain only Schedule Revision and Instructions sheets." }] };
  }
  const instructions = excel.getWorksheet(SCHEDULE_REVISION_INSTRUCTIONS_SHEET)!;
  if (text(instructions.getCell("A1").value) !== "PROGRACE_SCHEDULE_REVISION_VERSION" || Number(text(instructions.getCell("B1").value)) !== SCHEDULE_REVISION_TEMPLATE_VERSION) {
    return { workbook: null, errors: [{ level: "ERROR", message: "Unsupported ProgrACE schedule revision workbook." }] };
  }
  const sheet = excel.getWorksheet(SCHEDULE_REVISION_SHEET)!;
  if (sheet.columnCount > SCHEDULE_REVISION_HEADERS.length || sheet.rowCount > 501) {
    return { workbook: null, errors: [{ level: "ERROR", message: "The Schedule Revision sheet exceeds supported limits." }] };
  }
  const headers = SCHEDULE_REVISION_HEADERS.map((_, index) => text(sheet.getCell(1, index + 1).value));
  if (headers.some((header, index) => header !== SCHEDULE_REVISION_HEADERS[index])) {
    return { workbook: null, errors: [{ level: "ERROR", message: "Schedule Revision headers do not match version 2." }] };
  }

  const sessions = new Map<string, ScheduleRevisionPrescription>();
  for (let row = 2; row <= sheet.rowCount; row += 1) {
    const values = SCHEDULE_REVISION_HEADERS.map((_, index) => sheet.getRow(row).getCell(index + 1).value);
    if (values.every((value) => text(value) === "")) continue;
    if (values.some(isFormula)) { errors.push({ level: "ERROR", row, message: "Formula cells are not accepted as revision data." }); continue; }
    try {
      const operation = requiredText(values[0], "Operation", row, 10).toUpperCase() as ScheduleRevisionOperation;
      if (!["KEEP", "UPDATE", "ADD", "REMOVE"].includes(operation)) throw new Error(`Operation must be KEEP, UPDATE, ADD, or REMOVE at row ${row}.`);
      const prescriptionId = optionalText(values[1], "Prescription ID", row, 36);
      if (prescriptionId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(prescriptionId)) throw new Error(`Prescription ID is invalid at row ${row}.`);
      const weekNumber = positiveInteger(values[2], "Week", row, true)!;
      const scheduledDate = date(values[3], row);
      const phase = requiredText(values[4], "Phase", row, 80);
      const session = requiredText(values[5], "Session", row, 160);
      const trainingMenu = requiredText(values[6], "Training Menu", row, 20).toUpperCase();
      if (!TRAINING_MENUS.includes(trainingMenu as TrainingMenu)) throw new Error(`Unknown Training Menu at row ${row}.`);
      const title = requiredText(values[7], "Title", row, 160);
      const description = optionalText(values[8], "Description", row, 2000);
      const parsedComponent = component(values, row);
      const key = prescriptionId ? `id:${prescriptionId}` : `new:${weekNumber}:${session}`;
      const existing = sessions.get(key);
      if (!existing) {
        sessions.set(key, { operation, prescriptionId, weekNumber, scheduledDate, phase, session, trainingMenu: trainingMenu as TrainingMenu, title, description, components: [parsedComponent] });
      } else {
        if (existing.operation !== operation || existing.weekNumber !== weekNumber || existing.scheduledDate !== scheduledDate || existing.phase !== phase || existing.trainingMenu !== trainingMenu || existing.title !== title || existing.description !== description || existing.session !== session) {
          throw new Error(`Repeated Session fields must match at row ${row}.`);
        }
        if (existing.components.some((item) => item.sequenceOrder === parsedComponent.sequenceOrder)) throw new Error(`Component Order is duplicated at row ${row}.`);
        existing.components.push(parsedComponent);
      }
    } catch (error) {
      errors.push({ level: "ERROR", row, message: error instanceof Error ? error.message : `Row ${row} is invalid.` });
    }
  }
  if (sessions.size === 0) errors.push({ level: "ERROR", message: "The workbook does not contain any schedule sessions." });
  if (errors.length > 0) return { workbook: null, errors };
  const prescriptions = [...sessions.values()];
  prescriptions.forEach((item) => item.components.sort((left, right) => left.sequenceOrder - right.sequenceOrder));
  return { workbook: { templateVersion: SCHEDULE_REVISION_TEMPLATE_VERSION, prescriptions }, errors };
}
