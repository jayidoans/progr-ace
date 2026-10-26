import ExcelJS from "exceljs";

import { TRAINING_MENUS, WORKOUT_TYPES } from "@/src/features/training-import/template";
import type { ExistingRevisionPrescription } from "./types";
import {
  SCHEDULE_REVISION_HEADERS,
  SCHEDULE_REVISION_INSTRUCTIONS_SHEET,
  SCHEDULE_REVISION_SHEET,
  SCHEDULE_REVISION_TEMPLATE_VERSION,
} from "./types";

const headerFill = "3730A3";
const headerFont: Partial<ExcelJS.Font> = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };

export async function buildScheduleRevisionWorkbook(input: {
  programName: string;
  effectiveDate: string;
  prescriptions: ExistingRevisionPrescription[];
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "ProgrACE";
  workbook.title = `ProgrACE Schedule Revision — ${input.programName}`;
  const sheet = workbook.addWorksheet(SCHEDULE_REVISION_SHEET, { views: [{ state: "frozen", ySplit: 1, showGridLines: false }] });
  sheet.addRow([...SCHEDULE_REVISION_HEADERS]);
  sheet.getRow(1).height = 34;
  sheet.getRow(1).eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: `FF${headerFill}` } };
    cell.font = headerFont;
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  });
  const widths = [12, 38, 8, 13, 16, 18, 16, 24, 28, 16, 18, 18, 18, 13, 18, 14, 18, 18, 32];
  sheet.columns.forEach((column, index) => { column.width = widths[index]; });
  sheet.autoFilter = { from: "A1", to: "S1" };

  for (const prescription of input.prescriptions) {
    prescription.components.forEach((component) => {
      sheet.addRow([
        "KEEP", prescription.id, prescription.weekNumber, prescription.scheduledDate, prescription.phase,
        prescription.id, prescription.trainingMenu, prescription.title, prescription.description,
        component.sequenceOrder, component.componentType, component.targetDistanceM, component.targetDurationSec,
        component.repetitions, component.distancePerRepM, component.recoveryDurationSec,
        component.targetPaceMinSecPerKm, component.targetPaceMaxSecPerKm, component.instruction,
      ]);
    });
  }
  for (let row = 2; row <= 501; row += 1) {
    for (let column = 1; column <= SCHEDULE_REVISION_HEADERS.length; column += 1) {
      const cell = sheet.getCell(row, column);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFFFF" } };
      cell.font = { name: "Arial", size: 10, color: { argb: "FF111827" } };
      cell.alignment = { vertical: "middle" };
    }
    sheet.getCell(row, 1).dataValidation = { type: "list", formulae: ['"KEEP,UPDATE,ADD,REMOVE"'], allowBlank: false };
    sheet.getCell(row, 7).dataValidation = { type: "list", formulae: [`"${TRAINING_MENUS.join(",")}"`], allowBlank: false };
    sheet.getCell(row, 11).dataValidation = { type: "list", formulae: [`"${WORKOUT_TYPES.join(",")}"`], allowBlank: false };
  }
  sheet.getColumn(2).hidden = true;

  const instructions = workbook.addWorksheet(SCHEDULE_REVISION_INSTRUCTIONS_SHEET, { views: [{ showGridLines: false }] });
  instructions.getCell("A1").value = "PROGRACE_SCHEDULE_REVISION_VERSION";
  instructions.getCell("B1").value = SCHEDULE_REVISION_TEMPLATE_VERSION;
  instructions.getCell("A3").value = "ProgrACE Remaining Schedule Revision";
  instructions.getCell("A4").value = `Only edit sessions on or after ${input.effectiveDate}. Keep the Prescription ID column unchanged.`;
  instructions.getCell("A6").value = "Operation";
  instructions.getCell("B6").value = "Meaning";
  [["KEEP", "Leave an existing session unchanged."], ["UPDATE", "Change an existing future, unclaimed session."], ["ADD", "Add a new session; leave Prescription ID empty."], ["REMOVE", "Remove a future, unclaimed session."]].forEach((row) => instructions.addRow(row));
  instructions.getRow(1).eachCell((cell) => { cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: `FF${headerFill}` } }; cell.font = headerFont; });
  instructions.getCell("A3").font = { name: "Arial", size: 16, bold: true };
  instructions.getColumn(1).width = 38;
  instructions.getColumn(2).width = 90;
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
