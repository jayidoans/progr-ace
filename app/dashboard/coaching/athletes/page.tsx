import Link from "next/link";

import { Avatar, ComplianceBar } from "@/src/features/coaching/components/coach-ui";
import { getCoachAthletesProgress } from "@/src/features/evaluation/queries";
import { measureRouteWorkflow } from "@/src/features/performance/diagnostics";
import { formatRaceDate } from "@/src/features/race-goals/format";

export default async function CoachAthletesPage() {
  const data = await measureRouteWorkflow(
    { route: "dashboard.coaching.athletes", workflow: "coach.athletes.progress", operation: "route" },
    () => getCoachAthletesProgress(),
    (result) => ({ athletes: result.athletes.length, raceGoals: result.athletes.reduce((total, athlete) => total + athlete.goals.length, 0) }),
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Athletes</h1>
        <p className="mt-1 text-sm text-muted">Those who need your attention come first.</p>
      </header>

      {data.athletes.length === 0 ? (
        <section className="rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
          Athletes appear here once they choose you as their coach and you publish a program for them.
        </section>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {data.athletes.map((athlete) => {
            const goal = athlete.goals[0];
            const counts = goal.currentProgram.compliance;
            const attentionCount = counts.NEEDS_REVIEW + counts.MISSED;
            return (
              <li key={athlete.athleteId}>
                <Link className="grid items-center gap-4 p-4 sm:p-5 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_7rem]" href={`/dashboard/coaching/athletes/${athlete.athleteId}`}>
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar name={athlete.athleteName} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{athlete.athleteName}</span>
                      <span className="block truncate text-xs text-muted">{goal.raceName} · {formatRaceDate(goal.raceDate)}</span>
                      <span className="block truncate text-xs text-muted">{goal.currentProgram.name}{goal.status === "ACTIVE" ? "" : ` · ${goal.status}`}</span>
                    </span>
                  </span>
                  <ComplianceBar counts={counts} />
                  <span className={`text-sm font-semibold tabular-nums md:text-right ${attentionCount ? "text-warn" : "text-muted"}`}>
                    {attentionCount ? `${attentionCount} to check` : "On track"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
