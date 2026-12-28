import Link from "next/link";
import { isDemoDeployment } from "@/src/features/demo/server";

import { CoachTrainingView } from "@/src/features/coaching/components/coach-training-view";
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
      .filter((program) => program.status === "PUBLISHED" && program.race_goal.athlete.id === data.userId && program.race_goal.status === "ACTIVE" && program.end_date >= today)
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
            <h2 className="text-base font-semibold" id="programs-heading">{current ? "Other programs" : "History"}</h2>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {others.map((program) => (
                <li key={program.id}>
                  <Link className="flex min-h-14 items-center justify-between gap-3 py-3" href={`/dashboard/training/${program.id}`}>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{program.name}</span>
                      <span className="block text-xs text-muted">{formatTrainingDate(program.start_date)} – {formatTrainingDate(program.end_date)}</span>
                    </span>
                    <span className="text-xs text-muted">{program.race_goal.status === "COMPLETED" ? "Finished" : program.status === "CANCELLED" ? "Cancelled" : program.status === "ARCHIVED" ? "Archived" : program.status === "DRAFT" ? "Draft" : "Published"}</span>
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
    <CoachTrainingView
      activeGoals={activeGoals}
      activeProgramByGoal={activeProgramByGoal}
      canImport={!demoMode}
      errorBanner={errorBanner}
      messageBanner={messageBanner}
      raceGoals={data.raceGoals}
      visiblePrograms={visiblePrograms}
    />
  );
}
