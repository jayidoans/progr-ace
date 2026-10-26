import "server-only";

import { getCurrentUserRoles, requireAuthenticatedSession } from "@/src/features/auth/session";
import type { Json } from "@/src/types/database";
import type { NormalizedComponent } from "@/src/features/training-import/types";
import type { ExistingRevisionPrescription, RevisionPreview } from "./types";

type RevisionProgram = { id: string; name: string; start_date: string; end_date: string; status: string; created_by: string };

function isDate(value: string) {
  const parsed = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function nextIsoDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export async function requireScheduleRevisionProgram(programId: string) {
  const { supabase, user } = await requireAuthenticatedSession(`/dashboard/training/${programId}`);
  const [roles, result] = await Promise.all([
    getCurrentUserRoles(),
    supabase.from("training_programs").select("id, name, start_date, end_date, status, created_by").eq("id", programId).maybeSingle(),
  ]);
  const program = result.data as RevisionProgram | null;
  const permitted = Boolean(program && program.status === "PUBLISHED" && (roles.includes("ADMIN") || (roles.includes("COACH") && program.created_by === user.id)));
  if (result.error || !permitted) throw new Error("Schedule revision is unavailable.");
  return { supabase, user, program: program! };
}

export async function loadRevisionPrescriptions(programId: string, effectiveDate: string) {
  const { supabase, program } = await requireScheduleRevisionProgram(programId);
  if (!isDate(effectiveDate) || effectiveDate < program.start_date || effectiveDate > program.end_date) {
    throw new Error("The revision date is outside this training program.");
  }
  const { data: weeks, error } = await supabase
    .from("training_weeks")
    .select(`
      id, week_number, phase, planning_status, start_date, end_date,
      prescriptions:training_prescriptions (
        id, scheduled_date, training_menu, title, description, updated_at,
        components:prescription_components (
          id, sequence_order, component_type, target_distance_m, target_duration_sec,
          repetitions, distance_per_rep_m, recovery_duration_sec, target_pace_min_sec_per_km,
          target_pace_max_sec_per_km, instruction, updated_at
        )
      )
    `)
    .eq("training_program_id", programId)
    .order("start_date", { ascending: true });
  if (error) throw new Error("Unable to load the remaining training schedule.");

  type RawComponent = {
    id: string;
    updated_at: string;
    sequence_order: number;
    component_type: string;
    target_distance_m: number | null;
    target_duration_sec: number | null;
    repetitions: number | null;
    distance_per_rep_m: number | null;
    recovery_duration_sec: number | null;
    target_pace_min_sec_per_km: number | null;
    target_pace_max_sec_per_km: number | null;
    instruction: string | null;
  };
  type RawPrescription = { id: string; scheduled_date: string; training_menu: string; title: string; description: string | null; updated_at: string; components: RawComponent[] };
  type RawWeek = { id: string; week_number: number; phase: string; planning_status: string; start_date: string; end_date: string; prescriptions: RawPrescription[] };
  const loadedWeeks = (weeks ?? []) as unknown as RawWeek[];
  const future = loadedWeeks.flatMap((week) => week.prescriptions
    .filter((prescription) => prescription.scheduled_date >= effectiveDate)
    .map((prescription): ExistingRevisionPrescription => ({
      id: prescription.id,
      weekId: week.id,
      weekNumber: week.week_number,
      weekStartDate: week.start_date,
      weekEndDate: week.end_date,
      planningStatus: week.planning_status === "DRAFT" ? "DRAFT" : "PUBLISHED",
      phase: week.phase,
      scheduledDate: prescription.scheduled_date,
      trainingMenu: prescription.training_menu,
      title: prescription.title,
      description: prescription.description,
      updatedAt: prescription.updated_at,
      hasClaim: false,
      components: prescription.components
        .sort((left, right) => left.sequence_order - right.sequence_order)
        .map((component) => ({
          id: component.id,
          updatedAt: component.updated_at,
          sequenceOrder: component.sequence_order,
          componentType: component.component_type as NormalizedComponent["componentType"],
          targetDistanceM: component.target_distance_m,
          targetDurationSec: component.target_duration_sec,
          repetitions: component.repetitions,
          distancePerRepM: component.distance_per_rep_m,
          recoveryDurationSec: component.recovery_duration_sec,
          targetPaceMinSecPerKm: component.target_pace_min_sec_per_km,
          targetPaceMaxSecPerKm: component.target_pace_max_sec_per_km,
          instruction: component.instruction,
        })),
    })));
  const ids = future.map((prescription) => prescription.id);
  if (ids.length === 0) return { program, prescriptions: future };
  const { data: claims, error: claimError } = await supabase
    .from("training_claims")
    .select("prescription_id")
    .in("prescription_id", ids);
  if (claimError) throw new Error("Unable to determine schedule revision locks.");
  const claimed = new Set((claims ?? []).map((claim) => claim.prescription_id));
  future.forEach((prescription) => { prescription.hasClaim = claimed.has(prescription.id); });
  return { program, prescriptions: future };
}

export function revisionPreviewPayload(preview: RevisionPreview): Json {
  return {
    version: 1,
    operations: preview.operations.map((operation) => ({
      action: operation.action,
      prescription_id: operation.prescriptionId,
      week_number: operation.weekNumber,
      scheduled_date: operation.scheduledDate,
      phase: operation.phase,
      training_menu: operation.trainingMenu,
      title: operation.title,
      description: operation.description,
      components: operation.components.map((component) => ({
        component_type: component.componentType,
        target_distance_m: component.targetDistanceM,
        target_duration_sec: component.targetDurationSec,
        repetitions: component.repetitions,
        distance_per_rep_m: component.distancePerRepM,
        recovery_duration_sec: component.recoveryDurationSec,
        target_pace_min_sec_per_km: component.targetPaceMinSecPerKm,
        target_pace_max_sec_per_km: component.targetPaceMaxSecPerKm,
        instruction: component.instruction,
      })),
      expected: operation.expected ? {
        prescription_updated_at: operation.expected.prescriptionUpdatedAt,
        components: operation.expected.components.map((component) => ({ id: component.id, updated_at: component.updatedAt })),
      } : null,
    })),
  } as Json;
}

export function revisionPreviewSummary(preview: RevisionPreview): Json {
  const count = (action: string) => preview.operations.filter((operation) => operation.action === action).length;
  return {
    added: count("ADD"),
    updated: count("UPDATE"),
    removed: count("REMOVE"),
    unchanged: preview.unchanged,
    locked: preview.locked.map((item) => ({ title: item.title, reason: item.reason })),
  } as Json;
}
