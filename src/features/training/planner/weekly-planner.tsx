"use client";

import { DurationFields } from "@/src/features/ui/duration-fields";
import { useState } from "react";
import Link from "next/link";
import type React from "react";

import {
  createPublishedTrainingSession,
  createWeeklyTrainingSession,
  deleteWeeklyTrainingSession,
  extendTrainingProgramAndStartNextWeek,
  importDraftTrainingWeek,
  publishWeeklyTrainingPlan,
  startWeeklyTrainingPlan,
  updateWeeklyTrainingSession,
  updatePublishedTrainingSession,
} from "@/src/features/training/actions";
import { TRAINING_MENUS, WORKOUT_TYPES } from "@/src/features/training-import/template";
import type { PrescriptionWithComponents, TrainingScheduleWeek } from "@/src/features/training/queries";
import { formatTrainingDate } from "@/src/features/training/format";
import { FieldHelp } from "@/src/features/ui/field-help";
import { outlineButton, primaryButton } from "@/src/features/ui/kit";
import { CountUp } from "@/src/features/ui/count-up";

const input =
  "mt-1.5 min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft";

type ComponentDraft = {
  componentType: string;
  targetDistanceM: string;
  targetDurationSec: string;
  repetitions: string;
  distancePerRepM: string;
  recoveryDurationSec: string;
  targetPaceMinSecPerKm: string;
  targetPaceMaxSecPerKm: string;
  instruction: string;
};

const emptyComponent = (): ComponentDraft => ({
  componentType: "EASY",
  targetDistanceM: "",
  targetDurationSec: "",
  repetitions: "",
  distancePerRepM: "",
  recoveryDurationSec: "",
  targetPaceMinSecPerKm: "",
  targetPaceMaxSecPerKm: "",
  instruction: "",
});

const isTimeField = (field: string) => /DurationSec|PaceM/.test(field);

function componentDrafts(prescription?: PrescriptionWithComponents) {
  if (!prescription) return [emptyComponent()];
  return prescription.components.map((component) => ({
    componentType: component.component_type,
    targetDistanceM: component.target_distance_m?.toString() ?? "",
    targetDurationSec: component.target_duration_sec?.toString() ?? "",
    repetitions: component.repetitions?.toString() ?? "",
    distancePerRepM: component.distance_per_rep_m?.toString() ?? "",
    recoveryDurationSec: component.recovery_duration_sec?.toString() ?? "",
    targetPaceMinSecPerKm: component.target_pace_min_sec_per_km?.toString() ?? "",
    targetPaceMaxSecPerKm: component.target_pace_max_sec_per_km?.toString() ?? "",
    instruction: component.instruction ?? "",
  }));
}

function componentPayload(components: ComponentDraft[]) {
  const numberOrNull = (value: string) => value === "" ? null : Number(value);
  return JSON.stringify(components.map((component) => ({
    componentType: component.componentType,
    targetDistanceM: numberOrNull(component.targetDistanceM),
    targetDurationSec: numberOrNull(component.targetDurationSec),
    repetitions: numberOrNull(component.repetitions),
    distancePerRepM: numberOrNull(component.distancePerRepM),
    recoveryDurationSec: numberOrNull(component.recoveryDurationSec),
    targetPaceMinSecPerKm: numberOrNull(component.targetPaceMinSecPerKm),
    targetPaceMaxSecPerKm: numberOrNull(component.targetPaceMaxSecPerKm),
    instruction: component.instruction || null,
  })));
}

const PRIMARY_FIELDS = [
  ["targetDistanceM", "Target distance (m)", "The distance for this component, entered in metres."],
  ["targetDurationSec", "Target duration", "How long this part of the workout takes."],
] as const;

const ADVANCED_FIELDS = [
  ["repetitions", "Repetitions", "How many times the athlete repeats this workout component."],
  ["distancePerRepM", "Distance per rep (m)", "The distance for each repetition, entered in metres."],
  ["recoveryDurationSec", "Recovery", "The recovery time between repetitions."],
  ["targetPaceMinSecPerKm", "Pace min (per km)", "One end of the pace range, per kilometre."],
  ["targetPaceMaxSecPerKm", "Pace max (per km)", "The other end of the pace range, per kilometre."],
] as const;

/** One planned session as a row that opens into its editor. */
function SessionRow({ prescription, children }: { prescription: PrescriptionWithComponents; children: React.ReactNode }) {
  return (
    <details>
      <summary className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{prescription.title}</span>
          <span className="block text-xs text-muted">{formatTrainingDate(prescription.scheduled_date)}</span>
        </span>
        <span className="text-sm font-semibold text-accent">Edit</span>
      </summary>
      <div className="space-y-4 border-t border-line bg-sunken p-4">{children}</div>
    </details>
  );
}

function NumberField({ help, label, onChange, value }: { help: string; label: string; onChange: (value: string) => void; value: string }) {
  return (
    <label className="text-sm font-medium text-ink">
      {label} <FieldHelp label={label}>{help}</FieldHelp>
      <input className={input} min={1} onChange={(event) => onChange(event.target.value)} placeholder="Optional" type="number" value={value} />
    </label>
  );
}

function SessionForm({
  programId,
  week,
  prescription,
  published = false,
  today,
}: {
  programId: string;
  week: TrainingScheduleWeek;
  prescription?: PrescriptionWithComponents;
  published?: boolean;
  today?: string;
}) {
  const [components, setComponents] = useState(() => componentDrafts(prescription));
  const [initiallyOpen] = useState(() => componentDrafts(prescription).map((component) => ADVANCED_FIELDS.some(([field]) => component[field] !== "")));
  const action = published
    ? prescription ? updatePublishedTrainingSession : createPublishedTrainingSession
    : prescription ? updateWeeklyTrainingSession : createWeeklyTrainingSession;
  const minimumDate = published && today && today > week.start_date ? today : week.start_date;
  const updateComponent = (index: number, field: keyof ComponentDraft, value: string) => {
    setComponents((current) => current.map((component, itemIndex) =>
      itemIndex === index ? { ...component, [field]: value } : component,
    ));
  };

  return (
    <form action={action} className="space-y-5">
      <input name="programId" type="hidden" value={programId} />
      {prescription ? (
        <input name="prescriptionId" type="hidden" value={prescription.id} />
      ) : (
        <input name="weekId" type="hidden" value={week.id} />
      )}
      <input name="components" type="hidden" value={componentPayload(components)} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-ink">
          Date
          <input className={input} defaultValue={prescription?.scheduled_date ?? minimumDate} max={week.end_date} min={minimumDate} name="scheduledDate" required type="date" />
        </label>
        <label className="text-sm font-medium text-ink">
          Training menu <FieldHelp label="Training menu">The main training category used to organize this session.</FieldHelp>
          <select className={input} defaultValue={prescription?.training_menu ?? "EASY"} name="trainingMenu" required>
            {TRAINING_MENUS.map((menu) => <option key={menu}>{menu}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-ink sm:col-span-2">
          Title
          <input className={input} defaultValue={prescription?.title ?? ""} maxLength={160} name="title" placeholder="Easy Run" required />
        </label>
        <label className="text-sm font-medium text-ink sm:col-span-2">
          Description
          <textarea className={input} defaultValue={prescription?.description ?? ""} maxLength={2000} name="description" placeholder="Add optional coaching notes for this session..." rows={3} />
        </label>
      </div>

      <div className="space-y-4">
        <div>
          <h4 className="font-semibold text-ink">Workout details</h4>
          <p className="mt-1 text-xs text-muted">In the order the athlete should complete them.</p>
        </div>
        {components.map((component, index) => (
          <fieldset className="space-y-4 rounded-2xl border border-line bg-surface p-4" key={index}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="font-semibold text-ink">Component {index + 1}</legend>
              {components.length > 1 ? (
                <button className="min-h-11 rounded-xl px-3 text-sm font-semibold text-danger hover:bg-danger-soft" onClick={() => setComponents((current) => current.filter((_, itemIndex) => itemIndex !== index))} type="button">
                  Remove
                </button>
              ) : null}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="text-sm font-medium text-ink">
                Workout type <FieldHelp label="Workout type">The type of effort or activity for this part of the session.</FieldHelp>
                <select className={input} onChange={(event) => updateComponent(index, "componentType", event.target.value)} value={component.componentType}>
                  {WORKOUT_TYPES.map((type) => <option key={type}>{type}</option>)}
                </select>
              </label>
              {PRIMARY_FIELDS.map(([field, label, help]) => isTimeField(field)
                ? <DurationFields hours={field.startsWith("targetDuration")} key={field} label={label} onChange={(value) => updateComponent(index, field, value)} value={component[field]} />
                : <NumberField help={help} key={field} label={label} onChange={(value) => updateComponent(index, field, value)} value={component[field]} />)}
            </div>
            <details open={initiallyOpen[index]}>
              <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-accent">Intervals and pace</summary>
              <div className="grid gap-4 sm:grid-cols-3">{ADVANCED_FIELDS.map(([field, label, help]) => isTimeField(field)
                ? <DurationFields hours={field.startsWith("targetDuration")} key={field} label={label} onChange={(value) => updateComponent(index, field, value)} value={component[field]} />
                : <NumberField help={help} key={field} label={label} onChange={(value) => updateComponent(index, field, value)} value={component[field]} />)}</div>
            </details>
            <label className="block text-sm font-medium text-ink">
              Instruction
              <textarea className={input} maxLength={2000} onChange={(event) => updateComponent(index, "instruction", event.target.value)} placeholder="Optional" rows={2} value={component.instruction} />
            </label>
          </fieldset>
        ))}
        <button className="min-h-11 w-full rounded-xl border border-accent px-4 py-2 text-sm font-semibold text-accent hover:bg-accent-soft sm:w-auto" disabled={components.length >= 20} onClick={() => setComponents((current) => [...current, emptyComponent()])} type="button">
          + Add Component
        </button>
      </div>

      <button className="min-h-11 w-full rounded-xl bg-accent px-4 py-2 font-semibold text-on-accent hover:opacity-90 sm:w-auto" type="submit">
        {prescription ? "Save Training Session" : "Add Training Session"}
      </button>
    </form>
  );
}

export function PublishedWeekEditor({ programId, today, week }: { programId: string; today: string; week: TrainingScheduleWeek }) {
  const editablePrescriptions = week.prescriptions.filter(
    (prescription) => prescription.scheduled_date >= today && !prescription.claim,
  );
  const lockedCount = week.prescriptions.length - editablePrescriptions.length;

  return (
    <div className="mt-5 space-y-4 border-t border-line pt-5">
      <div>
        <h3 className="font-semibold text-ink">Edit published schedule</h3>
        <p className="mt-1 text-sm text-muted">
          Add or update sessions from today onward for this Athlete&apos;s selected program. Past or claimed sessions remain locked.
        </p>
        {lockedCount > 0 ? <p className="mt-1 text-xs text-muted">{lockedCount} session{lockedCount === 1 ? " is" : "s are"} locked.</p> : null}
      </div>

      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {editablePrescriptions.map((prescription) => (
          <SessionRow key={prescription.id} prescription={prescription}>
            <SessionForm published prescription={prescription} programId={programId} today={today} week={week} />
          </SessionRow>
        ))}
        <details>
          <summary className="min-h-14 cursor-pointer px-4 py-4 text-sm font-semibold text-accent">+ Add Training Session</summary>
          <div className="border-t border-line bg-sunken p-4">
            <SessionForm published programId={programId} today={today} week={week} />
          </div>
        </details>
      </div>
    </div>
  );
}

export function UnplannedWeekPlanner({ programId, week }: { programId: string; week: TrainingScheduleWeek }) {
  return (
    <div className="mt-4 rounded-xl bg-sunken px-4 py-5">
      <p className="text-sm text-muted">No training sessions have been planned for this week yet.</p>
      <form action={startWeeklyTrainingPlan} className="mt-4">
        <input name="programId" type="hidden" value={programId} />
        <input name="weekDate" type="hidden" value={week.start_date} />
        <button className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90" type="submit">
          Plan This Week
        </button>
      </form>
    </div>
  );
}

export function AddAnotherWeekPlanner({ programId, week }: { programId: string; week: TrainingScheduleWeek }) {
  return (
    <div className="mt-5 border-t border-line pt-5">
      <p className="text-sm text-muted">Continue planning with Week {week.week_number}.</p>
      <form action={startWeeklyTrainingPlan} className="mt-3">
        <input name="programId" type="hidden" value={programId} />
        <input name="weekDate" type="hidden" value={week.start_date} />
        <input name="showNextWeek" type="hidden" value="true" />
        <button className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90" type="submit">
          Add Another Week
        </button>
      </form>
    </div>
  );
}

export function ExtendProgramPlanner({ programId }: { programId: string }) {
  return (
    <details className="mt-5 border-t border-line pt-5">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold text-accent">Add Another Week</summary>
      <p className="mt-2 text-sm text-muted">This extends the program through Race Day and creates the next week as a draft. Published training already in the schedule will not change.</p>
      <form action={extendTrainingProgramAndStartNextWeek} className="mt-4">
        <input name="programId" type="hidden" value={programId} />
        <button className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90" type="submit">Extend to Race Day and Add Week</button>
      </form>
    </details>
  );
}

export function DraftWeekPlanner({ programId, week }: { programId: string; week: TrainingScheduleWeek }) {
  const [entryMode, setEntryMode] = useState<"MANUAL" | "XLSX">("MANUAL");
  const canImport = week.prescriptions.length === 0;

  const sessionCount = week.prescriptions.length;
  const tab = (active: boolean) => `min-h-11 rounded-lg px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${active ? "bg-surface text-ink shadow-sm" : "text-muted"}`;

  return (
    <div className="mt-5 space-y-5 border-t border-line pt-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-ink">Draft weekly plan</h3>
          <p><span className="text-5xl font-semibold tracking-tight tabular-nums"><CountUp value={sessionCount} /></span><span className="ml-2 text-muted">{sessionCount === 1 ? "session" : "sessions"}</span></p>
          <p className="text-xs text-muted">{sessionCount === 0 ? "Add at least one training session before publishing this week." : "Not visible to the athlete until you publish."}</p>
        </div>
        <form action={publishWeeklyTrainingPlan}>
          <input name="programId" type="hidden" value={programId} />
          <input name="weekId" type="hidden" value={week.id} />
          <button className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-50`} disabled={sessionCount === 0} type="submit">
            Publish Week
          </button>
        </form>
      </div>

      {sessionCount > 0 ? (
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {week.prescriptions.map((prescription) => (
            <SessionRow key={prescription.id} prescription={prescription}>
              <SessionForm prescription={prescription} programId={programId} week={week} />
              <details className="border-t border-line pt-2">
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-danger">Delete session</summary>
                <p className="text-sm text-muted">This session and its workout details will be removed from the draft week.</p>
                <form action={deleteWeeklyTrainingSession} className="mt-3">
                  <input name="programId" type="hidden" value={programId} />
                  <input name="prescriptionId" type="hidden" value={prescription.id} />
                  <button className="min-h-11 rounded-xl bg-danger px-4 py-2 text-sm font-semibold text-on-danger hover:opacity-90" type="submit">Confirm Delete</button>
                </form>
              </details>
            </SessionRow>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-grid grid-cols-2 gap-1 rounded-xl bg-sunken p-1">
          <button aria-pressed={entryMode === "MANUAL"} className={tab(entryMode === "MANUAL")} onClick={() => setEntryMode("MANUAL")} type="button">Add session</button>
          <button aria-pressed={entryMode === "XLSX"} className={tab(entryMode === "XLSX")} disabled={!canImport} onClick={() => setEntryMode("XLSX")} title={canImport ? undefined : "XLSX import is available only before sessions are added to this draft week."} type="button">Import XLSX</button>
        </div>
        <Link className={outlineButton} href="/dashboard/training/template">Download template</Link>
      </div>

      {entryMode === "MANUAL" ? (
        <div className="rounded-2xl border border-line bg-surface p-4">
          <SessionForm programId={programId} week={week} />
        </div>
      ) : (
        <form action={importDraftTrainingWeek} className="space-y-4 rounded-2xl border border-line bg-surface p-4">
          <input name="programId" type="hidden" value={programId} />
          <input name="weekId" type="hidden" value={week.id} />
          <div>
            <h4 className="font-semibold text-ink">Import Week {week.week_number}</h4>
            <p className="mt-1 text-sm text-muted">
              Use one ProgrACE XLSX week for {week.start_date} through {week.end_date}. Import is available only while this draft week is empty.
            </p>
          </div>
          <label className="block text-sm font-medium text-ink">
            ProgrACE Excel file
            <input
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className={input}
              name="template"
              required
              type="file"
            />
            <span className="mt-1 block text-xs text-muted">Excel (.xlsx) only, up to 1 MB. The workbook must contain exactly this week.</span>
          </label>
          <button className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90" type="submit">
            Import This Week
          </button>
        </form>
      )}
    </div>
  );
}
