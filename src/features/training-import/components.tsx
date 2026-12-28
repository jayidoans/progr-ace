import { confirmTrainingImport, uploadTrainingTemplate } from "@/src/features/training/actions";
import type { ProgramRaceGoal } from "@/src/features/training/queries";
import type { ImportIssue, NormalizedTrainingPlan } from "@/src/features/training-import/types";

const input = "mt-2 w-full rounded-xl border border-line-strong px-3 py-2 text-ink";

export function TrainingImportForm({ raceGoals }: { raceGoals: ProgramRaceGoal[] }) {
  return (
    <form action={uploadTrainingTemplate} className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium text-ink sm:col-span-2">Athlete race goal<select className={input} name="raceGoalId" required><option value="">Select race goal</option>{raceGoals.map((goal) => <option key={goal.id} value={goal.id}>{goal.athlete.full_name ?? goal.athlete.email ?? "Athlete"} — {goal.race.name}</option>)}</select><span className="mt-1 block text-xs text-muted">The selected race day remains the program&apos;s final date.</span></label>
      <label className="text-sm font-medium text-ink">Program name<input className={input} maxLength={160} name="name" placeholder="e.g. Marathon Preparation" required /></label>
      <label className="text-sm font-medium text-ink">Description<input className={input} maxLength={2000} name="description" placeholder="Optional coaching context" /></label>
      <label className="text-sm font-medium text-ink sm:col-span-2">ProgrACE Excel file<input accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className={input} name="template" required type="file" /><span className="mt-1 block text-xs text-muted">Use the ProgrACE template. Excel (.xlsx) files only, up to 1 MB; formulas and unsupported menus are rejected.</span></label>
      <button className="rounded-xl bg-accent px-4 py-2 font-semibold text-on-accent hover:opacity-90 sm:col-span-2" type="submit">Parse and preview</button>
    </form>
  );
}

export function ImportPreview({ previewId, plan, warnings, importedProgramId }: { previewId: string; plan: NormalizedTrainingPlan; warnings: ImportIssue[]; importedProgramId: string | null }) {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
        <p className="text-sm font-semibold">{plan.name} · draft after import</p>
        <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums">{plan.weeks.reduce((sum, week) => sum + week.prescriptions.length, 0)}</p>
        <p className="text-sm text-muted">sessions across {plan.weeks.length} weeks</p>
      </section>
      {warnings.length > 0 ? <section className="rounded-2xl bg-warn-soft p-5 text-sm text-warn"><h2 className="font-semibold">Needs review</h2><ul className="mt-2 list-disc space-y-1 pl-5">{warnings.map((warning, index) => <li key={`${warning.row}-${index}`}>{warning.row ? `Row ${warning.row}: ` : ""}{warning.message}</li>)}</ul></section> : null}
      {plan.weeks.map((week) => <section key={week.weekNumber}>
        <h2 className="text-base font-semibold">Week {week.weekNumber} <span className="font-normal text-muted">· {week.phase}</span></h2>
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {week.prescriptions.map((item) => <li className="flex flex-wrap items-baseline justify-between gap-2 py-2.5" key={item.session}>
            <span className="text-sm font-semibold">{item.title} <span className="font-medium text-muted">{item.trainingMenu.toLowerCase()} · {item.components.length} component{item.components.length === 1 ? "" : "s"}</span></span>
            <span className="text-xs tabular-nums text-muted">{new Date(`${item.scheduledDate}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</span>
          </li>)}
        </ul>
      </section>)}
      {importedProgramId ? <a className="inline-flex rounded-xl bg-accent px-4 py-2 font-semibold text-on-accent" href={`/dashboard/training/${importedProgramId}`}>Open training program</a> : <form action={confirmTrainingImport}><input name="previewId" type="hidden" value={previewId} /><button className="rounded-xl bg-accent px-4 py-2 font-semibold text-on-accent hover:opacity-90" type="submit">Add as draft program</button></form>}
    </div>
  );
}
