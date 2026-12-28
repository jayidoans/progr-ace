import Link from "next/link";
import { isDemoDeployment } from "@/src/features/demo/server";

import { TrainingImportForm } from "@/src/features/training-import/components";
import { formatTrainingDate } from "@/src/features/training/format";
import { getTrainingDashboardData } from "@/src/features/training/queries";
import { getTrainingPresetData } from "@/src/features/training-presets/queries";
import { TrainingPresetSection } from "@/src/features/training-presets/components";
import { getAthleteWeek } from "@/src/features/training/athlete-week";
import { AthleteWeekView } from "@/src/features/training/components/athlete-week-view";
import {
  measureRouteWorkflow,
  measureSync,
  withPerformanceRequestContext,
} from "@/src/features/performance/diagnostics";
import { getServerPerformanceRequestContext } from "@/src/features/performance/request-context";

const errors: Record<string, string> = {
  "invalid-import": "Choose a program, race goal, and XLSX file.",
  "unsafe-workbook": "The workbook failed XLSX security validation.",
  "parse-failed": "The workbook contains import errors.",
  "preview-create-failed": "The import preview could not be saved.",
  "invalid-program": "The program could not be found.",
  "preset-invalid": "Check your weekly distance and longest run. The longest run cannot exceed the weekly distance.",
  "preset-days": "Choose at least three running days.",
  "preset-long-run-day": "The long run day must be Saturday or Sunday and one of your running days.",
  "preset-selection-failed": "The plan could not be created. Check that your running base meets the minimum and that you have no current program.",
  "goal-invalid": "Check the race, date, and target finish time.",
  "goal-failed": "The race target could not be saved. The date must be in the future and you can have only one active goal.",
};

const messages: Record<string, string> = {
  "draft-deleted": "Draft training program deleted.",
  "goal-set": "Race target saved. Now set up your plan.",
};

export default async function TrainingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; detail?: string; message?: string }>;
}) {
  const performance = await getServerPerformanceRequestContext("dashboard.training");
  const demoMode = isDemoDeployment();
  const [data, params] = await Promise.all([
    measureRouteWorkflow(
      withPerformanceRequestContext(
        { route: "dashboard.training", workflow: "training.dashboard", operation: "route" },
        performance.context,
      ),
      () => getTrainingDashboardData(),
      (result) => ({ programs: result.programs.length, raceGoals: result.raceGoals.length }),
      performance.settings,
    ),
    searchParams,
  ]);
  const { activeGoals, activeProgramByGoal, visiblePrograms } = measureSync(
    withPerformanceRequestContext(
      {
        route: "dashboard.training",
        workflow: "training.dashboard",
        operation: "list-transform",
        counts: { programs: data.programs.length, raceGoals: data.raceGoals.length },
      },
      performance.context,
    ),
    () => {
      const activeGoals = data.raceGoals.filter((goal) => goal.status === "ACTIVE");
      const activeProgramByGoal = new Map<string, (typeof data.programs)[number]>();
      data.programs
        .filter((program) => program.status === "PUBLISHED")
        .sort((a, b) => b.start_date.localeCompare(a.start_date))
        .forEach((program) => {
          if (!activeProgramByGoal.has(program.race_goal.id)) {
            activeProgramByGoal.set(program.race_goal.id, program);
          }
        });
      activeGoals.sort((a, b) => Number(activeProgramByGoal.has(a.id)) - Number(activeProgramByGoal.has(b.id)));
      const visiblePrograms = data.isAuthor
        ? data.programs.filter((program) => program.created_by === data.userId)
        : data.programs;
      return { activeGoals, activeProgramByGoal, visiblePrograms };
    },
    performance.settings,
  );
  const presetData = await getTrainingPresetData(data.isAuthor);
  const errorBanner = params.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{errors[params.error] ?? "The training request failed."}{params.detail ? ` ${params.detail}` : ""}</p> : null;
  const messageBanner = params.message ? <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent" role="status">{messages[params.message] ?? "Training program updated."}</p> : null;

  if (!data.isAuthor) {
    const today = presetData?.today ?? "";
    const own = data.programs
      .filter((program) => program.status === "PUBLISHED" && program.race_goal.athlete.id === data.userId && program.end_date >= today)
      .sort((a, b) => a.start_date.localeCompare(b.start_date));
    const current = own.find((program) => program.start_date <= today) ?? own[0] ?? null;
    const week = current ? await getAthleteWeek(current) : null;
    const others = visiblePrograms.filter((program) => program.id !== current?.id);
    const hasGoalProgram = data.programs.some((program) => program.race_goal.id === presetData?.goal?.id && (program.status === "DRAFT" || program.status === "PUBLISHED"));

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <header className="pb-2">
          <h1 className="text-2xl font-semibold tracking-tight">Training</h1>
          {current ? <p className="mt-1 text-sm text-muted">{current.race_goal.race.name} · {formatTrainingDate(current.race_goal.race.event_date)}</p> : null}
        </header>
        {errorBanner}
        {messageBanner}
        {current && week ? <AthleteWeekView automatic={current.evaluation_mode === "AUTOMATIC"} programId={current.id} readOnly={demoMode} week={week} /> : null}
        {presetData && !hasGoalProgram ? <TrainingPresetSection currentProgramId={null} data={presetData} readOnly={demoMode} /> : null}
        {others.length > 0 ? (
          <section aria-labelledby="programs-heading" className="pt-4">
            <h2 className="text-base font-semibold" id="programs-heading">{current ? "Other programs" : "Your programs"}</h2>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {others.map((program) => (
                <li key={program.id}>
                  <Link className="flex min-h-14 items-center justify-between gap-3 py-3" href={`/dashboard/training/${program.id}`}>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{program.name}</span>
                      <span className="block text-xs text-muted">{formatTrainingDate(program.start_date)} – {formatTrainingDate(program.end_date)}</span>
                    </span>
                    <span className="text-xs text-muted">{program.status === "CANCELLED" ? "Cancelled" : program.status === "ARCHIVED" ? "Archived" : program.status === "DRAFT" ? "Draft" : "Published"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {!current && others.length === 0 && !presetData?.goal ? <p className="text-sm text-muted">No program yet. Start a plan above, or <Link className="font-semibold text-accent" href="/dashboard/profile#coach">choose a coach</Link>.</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Training programs</h1>
          <p className="mt-3 max-w-2xl text-muted">Create and manage structured training plans to guide athletes toward their race goals.</p>
        </div>
        {data.isAuthor && !demoMode ? <div className="flex flex-wrap gap-3"><Link className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent" href="/dashboard/training/new">Create Program</Link><Link className="rounded-xl border border-accent px-4 py-2 text-sm font-semibold text-accent" href="/dashboard/training/template">Download XLSX Template</Link></div> : null}
      </header>
      {errorBanner}
      {messageBanner}
      <section className="rounded-2xl bg-surface p-6 border border-line">
        <h2 className="text-xl font-semibold">My Programs</h2>
        {visiblePrograms.length === 0 ? <p className="mt-4 text-sm text-muted">You have not created a training program yet. Choose an athlete&apos;s active race goal to start planning.</p> : <div className="mt-5 grid gap-4 sm:grid-cols-2">{visiblePrograms.map((program) => <Link className="rounded-2xl border border-line p-4 hover:border-line-strong" href={`/dashboard/training/${program.id}`} key={program.id}><div className="flex justify-between gap-3"><h3 className="font-semibold">{program.name}</h3><span className={`text-xs font-semibold ${program.status === "CANCELLED" ? "text-ink" : "text-accent"}`}>{program.status === "CANCELLED" ? "Cancelled" : program.status === "ARCHIVED" ? "Archived" : program.status === "DRAFT" ? "Draft" : "Published"}</span></div><p className="mt-2 text-sm text-muted">{program.race_goal.athlete.full_name ?? "Athlete"} · {program.race_goal.race.name}</p><p className="mt-1 text-xs text-muted">{formatTrainingDate(program.start_date)} – {formatTrainingDate(program.end_date)}</p></Link>)}</div>}
      </section>
      {data.isAuthor ? <section className="rounded-2xl bg-surface p-6 border border-line"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-semibold">Athletes with active race goals</h2><p className="mt-2 text-sm text-muted">Athletes without a published program are shown first.</p></div><Link className="text-sm font-semibold text-accent hover:opacity-80" href="/dashboard/race-goals">View race goals →</Link></div>{activeGoals.length === 0 ? <p className="mt-4 text-sm text-muted">Athletes appear here after they choose you as their coach and set a race goal.</p> : <div className="mt-5 grid gap-4 sm:grid-cols-2">{activeGoals.map((goal) => { const program = activeProgramByGoal.get(goal.id); return <div className="rounded-2xl border border-line p-4" key={goal.id}><p className="font-semibold">{goal.athlete.full_name ?? goal.athlete.email ?? "Athlete"}</p><p className="mt-1 text-sm text-muted">{goal.race.name}</p><p className="mt-1 text-xs text-muted">Race date: {formatTrainingDate(goal.race.event_date)}</p>{program ? <Link className="mt-4 inline-flex rounded-xl border border-accent px-3 py-2 text-sm font-semibold text-accent hover:bg-accent-soft" href={`/dashboard/training/${program.id}`}>Evaluate Training Program</Link> : <Link className="mt-4 inline-flex rounded-xl border border-accent px-3 py-2 text-sm font-semibold text-accent hover:bg-accent-soft" href={`/dashboard/training/new?raceGoalId=${goal.id}`}>Create training program</Link>}</div>; })}</div>}</section> : null}
      {data.isAuthor && !demoMode ? <section className="rounded-2xl bg-surface p-6 border border-line"><h2 className="text-xl font-semibold">Import training plan</h2><p className="mt-2 text-sm text-muted">Upload your Excel plan, review the sessions, and confirm when everything looks right.</p><div className="mt-6"><TrainingImportForm raceGoals={data.raceGoals} /></div></section> : null}
    </div>
  );
}
