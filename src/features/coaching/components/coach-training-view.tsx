import Link from "next/link";
import type { ReactNode } from "react";

import { Avatar, outlineButton, primaryButton } from "@/src/features/coaching/components/coach-ui";
import { formatTrainingDate } from "@/src/features/training/format";
import type { getTrainingDashboardData } from "@/src/features/training/queries";
import { TrainingImportForm } from "@/src/features/training-import/components";
import { CountUp } from "@/src/features/ui/count-up";

type Data = Awaited<ReturnType<typeof getTrainingDashboardData>>;

const statusLabel: Record<string, string> = {
  DRAFT: "Draft",
  CANCELLED: "Cancelled",
  ARCHIVED: "Archived",
  PUBLISHED: "Published",
};

export function CoachTrainingView({
  activeGoals,
  activeProgramByGoal,
  canImport,
  errorBanner,
  messageBanner,
  raceGoals,
  visiblePrograms,
}: {
  activeGoals: Data["raceGoals"];
  activeProgramByGoal: Map<string, Data["programs"][number]>;
  canImport: boolean;
  errorBanner: ReactNode;
  messageBanner: ReactNode;
  raceGoals: Data["raceGoals"];
  visiblePrograms: Data["programs"];
}) {
  const waiting = activeGoals.filter((goal) => !activeProgramByGoal.has(goal.id));
  const isHistory = (program: Data["programs"][number]) =>
    program.race_goal.status !== "ACTIVE" || program.status === "CANCELLED" || program.status === "ARCHIVED";
  const current = visiblePrograms.filter((program) => !isHistory(program));
  const history = visiblePrograms.filter(isHistory);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Training programs</h1>
        {canImport ? <Link className={primaryButton} href="/dashboard/training/new">Create program</Link> : null}
      </header>
      {errorBanner}
      {messageBanner}

      <section aria-labelledby="waiting-heading" className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
        <h2 className="text-sm font-semibold" id="waiting-heading">Waiting for a plan</h2>
        <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums"><CountUp value={waiting.length} /></p>
        {activeGoals.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Athletes appear here after they choose you as their coach and set a race goal.</p>
        ) : waiting.length === 0 ? (
          <p className="mt-2 text-sm">Every athlete with an active race goal has a published program.</p>
        ) : (
          <ul className="mt-5 divide-y divide-line border-t border-line">
            {waiting.map((goal) => {
              const name = goal.athlete.full_name ?? goal.athlete.email ?? "Athlete";
              return (
                <li className="flex flex-wrap items-center gap-3 py-3" key={goal.id}>
                  <Avatar name={name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{name}</span>
                    <span className="block truncate text-xs text-muted">{goal.race.name} · {formatTrainingDate(goal.race.event_date)}</span>
                  </span>
                  <Link className={outlineButton} href={`/dashboard/training/new?raceGoalId=${goal.id}`}>Create plan</Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="programs-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold" id="programs-heading">My programs</h2>
          <Link className="text-sm font-semibold text-accent" href="/dashboard/race-goals">Race goals →</Link>
        </div>
        {current.length === 0 ? <p className="mt-3 text-sm text-muted">No running programs.</p> : <ProgramList programs={current} />}
        {history.length > 0 ? (
          <details className="mt-4">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">History ({history.length})</summary>
            <ProgramList programs={history} />
          </details>
        ) : null}
      </section>

      {canImport ? (
        <details className="rounded-2xl border border-line bg-surface p-5">
          <summary className="cursor-pointer text-sm font-semibold">Import a plan from Excel</summary>
          <p className="mt-3 text-sm text-muted">
            Upload your plan, review the sessions, then confirm. <Link className="font-semibold text-accent" href="/dashboard/training/template">Download the XLSX template</Link>
          </p>
          <div className="mt-5"><TrainingImportForm raceGoals={raceGoals} /></div>
        </details>
      ) : null}
    </div>
  );
}

function ProgramList({ programs }: { programs: Data["programs"] }) {
  return (
    <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
      {programs.map((program) => {
        const name = program.race_goal.athlete.full_name ?? "Athlete";
        const finished = program.race_goal.status === "COMPLETED";
        return (
          <li key={program.id}>
            <Link className="flex items-center gap-3 p-4" href={`/dashboard/training/${program.id}`}>
              <Avatar name={name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{program.name}</span>
                <span className="block truncate text-xs text-muted">{name} · {program.race_goal.race.name}</span>
                <span className="block text-xs text-muted">{formatTrainingDate(program.start_date)} – {formatTrainingDate(program.end_date)}</span>
              </span>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${finished ? "bg-sunken" : program.status === "PUBLISHED" ? "bg-accent-soft text-accent" : program.status === "DRAFT" ? "bg-warn-soft text-warn" : "bg-sunken"}`}>
                {finished ? "Finished" : statusLabel[program.status] ?? program.status}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
