import type { NormalizedComponent, TrainingMenu } from "@/src/features/training-import/types";

export const SCHEDULE_REVISION_TEMPLATE_VERSION = 2;
export const SCHEDULE_REVISION_SHEET = "Schedule Revision";
export const SCHEDULE_REVISION_INSTRUCTIONS_SHEET = "Instructions";

export const SCHEDULE_REVISION_HEADERS = [
  "Operation",
  "Prescription ID",
  "Week",
  "Date",
  "Phase",
  "Session",
  "Training Menu",
  "Title",
  "Description",
  "Component Order",
  "Workout Type",
  "Target Distance",
  "Target Duration",
  "Repetitions",
  "Distance Per Rep",
  "Recovery",
  "Target Pace Min",
  "Target Pace Max",
  "Instruction",
] as const;

export type ScheduleRevisionOperation = "KEEP" | "UPDATE" | "ADD" | "REMOVE";

export type ScheduleRevisionPrescription = {
  operation: ScheduleRevisionOperation;
  prescriptionId: string | null;
  weekNumber: number;
  scheduledDate: string;
  phase: string;
  session: string;
  trainingMenu: TrainingMenu;
  title: string;
  description: string | null;
  components: NormalizedComponent[];
};

export type ScheduleRevisionWorkbook = {
  templateVersion: typeof SCHEDULE_REVISION_TEMPLATE_VERSION;
  prescriptions: ScheduleRevisionPrescription[];
};

export type RevisionComponentSnapshot = { id: string; updatedAt: string };

export type ExistingRevisionPrescription = {
  id: string;
  weekId: string;
  weekNumber: number;
  weekStartDate: string;
  weekEndDate: string;
  planningStatus: "DRAFT" | "PUBLISHED";
  phase: string;
  scheduledDate: string;
  trainingMenu: string;
  title: string;
  description: string | null;
  updatedAt: string;
  hasClaim: boolean;
  components: Array<NormalizedComponent & RevisionComponentSnapshot>;
};

export type RevisionOperation = {
  action: "ADD" | "UPDATE" | "REMOVE";
  prescriptionId: string | null;
  weekNumber: number;
  scheduledDate: string;
  phase: string;
  trainingMenu: string;
  title: string;
  description: string | null;
  components: NormalizedComponent[];
  expected: {
    prescriptionUpdatedAt: string;
    components: RevisionComponentSnapshot[];
  } | null;
};

export type RevisionPreview = {
  operations: RevisionOperation[];
  locked: Array<{ prescriptionId: string; title: string; reason: string }>;
  unchanged: number;
  errors: string[];
};
