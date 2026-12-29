import { DurationFields } from "@/src/features/ui/duration-fields";
import {
  addPrescriptionComponent,
  addTrainingPrescription,
  addTrainingWeek,
  createTrainingProgram,
  publishTrainingProgram,
} from "@/src/features/training/actions";
import { TRAINING_MENUS, WORKOUT_TYPES } from "@/src/features/training-import/template";
import { CopyProgramForm } from "@/src/features/training/programs/components/copy-program-form";
import { FieldHelp } from "@/src/features/ui/field-help";
import type {
  CopyableTrainingProgram,
  ProgramRaceGoal,
  TrainingProgramEditorCatalog,
} from "@/src/features/training/queries";

const input =
  "mt-2 w-full rounded-xl border border-line-strong px-3 py-2 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft";

export function ProgramForm({ raceGoals, selectedRaceGoalId }: { raceGoals: ProgramRaceGoal[]; selectedRaceGoalId?: string }) {
  return (
    <form action={createTrainingProgram} className="mt-8 grid gap-5 rounded-2xl bg-surface p-6 border border-line sm:grid-cols-2">
      <label className="block text-sm font-medium text-ink sm:col-span-2">
        Athlete race goal
        <select className={input} defaultValue={selectedRaceGoalId ?? ""} name="raceGoalId" required>
          <option value="">Select a race goal</option>
          {raceGoals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.athlete.full_name ?? goal.athlete.email ?? "Athlete"} — {goal.race.name} · Race day {goal.race.event_date}
            </option>
          ))}
        </select>
        <span className="mt-1 block text-xs font-normal text-muted">The race day sets the program&apos;s final date.</span>
      </label>
      <label className="block text-sm font-medium text-ink sm:col-span-2">
        Program name
        <input className={input} maxLength={160} name="name" placeholder="e.g. Jakarta Marathon Preparation" required />
      </label>
      <label className="block text-sm font-medium text-ink sm:col-span-2">
        Start date
        <input className={input} name="startDate" required type="date" />
      </label>
      <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent sm:col-span-2">The program ends on the selected Race Goal&apos;s race day, so you can plan week by week until the event.</p>
      <label className="block text-sm font-medium text-ink sm:col-span-2">
        Description
        <textarea className={input} maxLength={2000} name="description" placeholder="Add optional coaching context for this program..." rows={4} />
      </label>
      <button className="rounded-xl bg-accent px-4 py-2 font-semibold text-on-accent hover:opacity-90 sm:col-span-2" type="submit">
        Create draft program to race day
      </button>
    </form>
  );
}

export function CopyProgramList({
  programs,
  destinationGoals,
}: {
  programs: CopyableTrainingProgram[];
  destinationGoals: ProgramRaceGoal[];
}) {
  const eligible = programs
    .map((program) => ({
      program,
      goals: destinationGoals.filter((goal) => goal.race.id === program.race_goal.race.id),
    }))
    .filter(({ goals }) => goals.length > 0);

  return (
    <details className="mt-6 rounded-2xl border border-line bg-surface p-5">
      <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Copy an existing program</summary>
      <div>
        <p className="mt-2 text-sm text-muted">Reuse a Coach-owned plan for another athlete in the same race. The copy starts as a fresh draft.</p>
      </div>
      {eligible.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-sunken p-4 text-sm text-muted">No existing training programs are available to copy for these active race goals. You can still create a new program above.</p>
      ) : (
        <div className="mt-5 space-y-4">
          {eligible.map(({ program, goals }) => <CopyProgramForm goals={goals} key={program.id} program={program} />)}
        </div>
      )}
    </details>
  );
}

export function WeekForm({ programId }: { programId: string }) {
  return (
    <form action={addTrainingWeek} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <input name="programId" type="hidden" value={programId} />
      <label className="text-sm font-medium text-ink">Week number<input className={input} min={1} name="weekNumber" required type="number" /></label>
      <label className="text-sm font-medium text-ink">Phase<input className={input} name="phase" placeholder="e.g. Build" required /></label>
      <label className="text-sm font-medium text-ink">Monday<input className={input} name="startDate" required type="date" /></label>
      <label className="text-sm font-medium text-ink">Sunday<input className={input} name="endDate" required type="date" /></label>
      <button className="self-end rounded-xl border border-accent px-4 py-2 font-semibold text-accent hover:bg-accent-soft" type="submit">Add week</button>
    </form>
  );
}

const optionalNumberFields = [
  ["targetDistanceM", "Target distance (m)"],
  ["targetDurationSec", "Target duration"],
  ["repetitions", "Repetitions"],
  ["distancePerRepM", "Distance per rep (m)"],
  ["recoveryDurationSec", "Recovery"],
  ["targetPaceMinSecPerKm", "Pace min (per km)"],
  ["targetPaceMaxSecPerKm", "Pace max (per km)"],
] as const;

const componentHelp = {
  targetDistanceM: "The distance for this part of the workout, entered in metres.",
  targetDurationSec: "The duration for this part of the workout.",
  repetitions: "How many times the athlete repeats this workout component.",
  distancePerRepM: "The distance for each repetition, entered in metres.",
  recoveryDurationSec: "The recovery time between repetitions.",
  targetPaceMinSecPerKm: "The slower end of the target pace range, per kilometre.",
  targetPaceMaxSecPerKm: "The faster end of the target pace range, per kilometre.",
} as const;

function ComponentFields() {
  return (
    <>
      <label className="text-sm font-medium text-ink">Workout type <FieldHelp label="Workout type">The type of effort or activity for this part of the session.</FieldHelp><select className={input} name="componentType" required>{WORKOUT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
      <label className="text-sm font-medium text-ink">Component order<input className={input} defaultValue={1} min={1} name="sequenceOrder" required type="number" /></label>
      {optionalNumberFields.map(([name, label]) => /DurationSec|PaceM/.test(name) ? (
        <DurationFields hours={name === "targetDurationSec"} key={name} label={label} name={name} />
      ) : (
        <label className="text-sm font-medium text-ink" key={name}>{label} <FieldHelp label={label}>{componentHelp[name]}</FieldHelp><input className={input} min={1} name={name} placeholder="Optional" type="number" /></label>
      ))}
      <label className="text-sm font-medium text-ink sm:col-span-2">Instruction<textarea className={input} maxLength={2000} name="instruction" placeholder="Add optional instructions for the athlete..." rows={2} /></label>
    </>
  );
}

export function PrescriptionForm({ programId, weeks }: { programId: string; weeks: TrainingProgramEditorCatalog["weeks"] }) {
  return (
    <form action={addTrainingPrescription} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <input name="programId" type="hidden" value={programId} />
      <label className="text-sm font-medium text-ink">Week<select className={input} name="trainingWeekId" required><option value="">Select week</option>{weeks.map((week) => <option key={week.id} value={week.id}>Week {week.week_number} — {week.phase}</option>)}</select></label>
      <label className="text-sm font-medium text-ink">Training day<input className={input} name="scheduledDate" required type="date" /></label>
      <label className="text-sm font-medium text-ink">Training menu <FieldHelp label="Training menu">The main training category used to organize this session.</FieldHelp><select className={input} name="trainingMenu" required>{TRAINING_MENUS.map((menu) => <option key={menu}>{menu}</option>)}</select></label>
      <label className="text-sm font-medium text-ink sm:col-span-2">Title<input className={input} name="title" placeholder="e.g. Speed session" required /></label>
      <label className="text-sm font-medium text-ink">Description<input className={input} name="description" placeholder="Optional session summary" /></label>
      <ComponentFields />
      <button className="rounded-xl border border-accent px-4 py-2 font-semibold text-accent hover:bg-accent-soft sm:col-span-2 lg:col-span-3" disabled={weeks.length === 0} type="submit">Add prescription and first component</button>
    </form>
  );
}

export function ComponentForm({ programId, weeks }: { programId: string; weeks: TrainingProgramEditorCatalog["weeks"] }) {
  const prescriptions = weeks.flatMap((week) => week.prescriptions);
  return (
    <form action={addPrescriptionComponent} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <input name="programId" type="hidden" value={programId} />
      <label className="text-sm font-medium text-ink sm:col-span-2 lg:col-span-3">Prescription<select className={input} name="prescriptionId" required><option value="">Select prescription</option>{prescriptions.map((item) => <option key={item.id} value={item.id}>{item.scheduled_date} — {item.title}</option>)}</select></label>
      <ComponentFields />
      <button className="rounded-xl border border-accent px-4 py-2 font-semibold text-accent hover:bg-accent-soft sm:col-span-2 lg:col-span-3" disabled={prescriptions.length === 0} type="submit">Add component</button>
    </form>
  );
}

export function PublishProgramForm({ programId }: { programId: string }) {
  return (
    <form action={publishTrainingProgram}>
      <input name="programId" type="hidden" value={programId} />
      <button className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90" type="submit">Publish program</button>
    </form>
  );
}
