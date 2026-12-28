import Link from "next/link";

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
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold text-ink tracking-tight">Athletes</h1>
        <p className="mt-3 max-w-2xl text-muted">
          Follow the athletes you coach, their race goals, and the training sessions that need attention.
        </p>
      </header>

      {data.athletes.length === 0 ? (
        <section className="rounded-2xl bg-surface p-6 text-sm text-muted border border-line">
          Athletes appear here once they choose you as their coach and you publish a program for them.
        </section>
      ) : (
        <section className="grid gap-4 lg:grid-cols-2">
          {data.athletes.map((athlete) => {
            const goal = athlete.goals[0];
            const counts = goal.currentProgram.compliance;
            const attentionCount = counts.NEEDS_REVIEW + counts.MISSED;
            return (
              <article className="min-w-0 rounded-2xl bg-surface p-5 border border-line sm:p-6" key={athlete.athleteId}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-semibold text-ink">{athlete.athleteName}</h2>
                    <p className="mt-1 break-all text-sm text-muted">{athlete.athleteEmail ?? "Email unavailable"}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${goal.status === "ACTIVE" ? "bg-accent-soft text-accent" : "bg-sunken text-ink"}`}>
                    {goal.status}
                  </span>
                </div>
                <div className="mt-5">
                  <p className="font-semibold text-ink">{goal.raceName}</p>
                  <p className="mt-1 text-sm text-muted">Race date: {formatRaceDate(goal.raceDate)}</p>
                  <p className="mt-1 text-sm text-muted">{goal.currentProgram.name}</p>
                  <p className="mt-1 text-xs text-muted">
                    {goal.currentProgram.currentWeekNumber
                      ? `Current published week ${goal.currentProgram.currentWeekNumber}`
                      : "No published session in the current week"}
                  </p>
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
                  {[
                    ["Verified", counts.VERIFIED],
                    ["Partial", counts.PARTIAL],
                    ["Review", counts.NEEDS_REVIEW],
                    ["Missed", counts.MISSED],
                    ["Upcoming", counts.UPCOMING],
                  ].map(([label, value]) => (
                    <div className="rounded-xl bg-sunken p-3" key={label}>
                      <dt className="text-xs text-muted">{label}</dt>
                      <dd className="mt-1 font-semibold text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <p className={`text-sm ${attentionCount ? "font-semibold text-warn" : "text-muted"}`}>
                    {attentionCount ? `${attentionCount} sessions may need attention` : "No review or missed-session follow-up"}
                  </p>
                  <Link className="inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 text-sm font-semibold text-accent hover:bg-accent-soft" href={`/dashboard/coaching/athletes/${athlete.athleteId}`}>
                    View Training Progress
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
