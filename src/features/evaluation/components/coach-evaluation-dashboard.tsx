import Link from "next/link";

import { FinishProgramForm } from "@/src/features/coaching/components/finish-program-form";

import { formatDistance } from "@/src/features/activities/format";
import { Avatar, ComplianceBar, primaryButton } from "@/src/features/coaching/components/coach-ui";
import type { CoachEvaluationDashboard } from "@/src/features/evaluation/queries";
import { formatTrainingDate } from "@/src/features/training/format";
import { summarizeCoachTrainingInsights } from "@/src/features/training-insights/coach-presentation";
import { WeekTrend } from "@/src/features/training-insights/components/coach-training-insights";
import type { CoachTrainingInsightsProjection } from "@/src/features/training-insights/queries";
import { CountUp } from "@/src/features/ui/count-up";

/** The review and missed lists are capped by the query. */
const LIST_LIMIT = 8;

export function CoachEvaluationDashboard({
  data,
  insights,
}: {
  data: CoachEvaluationDashboard;
  insights: CoachTrainingInsightsProjection;
}) {
  const week = summarizeCoachTrainingInsights(insights.summaries);
  const waiting = data.needsReview.length;
  const next = data.needsReview[0];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{data.isAdmin ? "All coaching" : "Coaching"}</h1>
        <p className="mt-1 text-sm text-muted tabular-nums">
          {data.athletes.length} {data.athletes.length === 1 ? "athlete" : "athletes"} · {data.programs.length} {data.programs.length === 1 ? "program" : "programs"}
        </p>
      </header>

      {data.readyToFinish.length > 0 ? (
        <section aria-labelledby="finish-heading" className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-sm font-semibold" id="finish-heading">Race day has passed</h2>
          <ul className="mt-2 divide-y divide-line">
            {data.readyToFinish.map((program) => (
              <li className="flex flex-wrap items-start justify-between gap-3 py-3" key={program.goalId}>
                <Link className="min-w-0" href={`/dashboard/training/${program.id}`}>
                  <span className="block text-sm font-semibold">{program.athleteName}</span>
                  <span className="block text-xs text-muted">{program.raceName} · {formatTrainingDate(program.raceDate)}</span>
                </Link>
                <FinishProgramForm athleteId={program.athleteId} goalId={program.goalId} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="review-heading" className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold" id="review-heading">Waiting for your review</h2>
            <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums">
              <CountUp value={waiting} />{waiting === LIST_LIMIT ? "+" : ""}
            </p>
            <p className="mt-2 text-sm text-muted tabular-nums">
              This week: {week.missed} missed · {week.athletesRequiringFollowUp} {week.athletesRequiringFollowUp === 1 ? "athlete needs" : "athletes need"} follow-up
            </p>
          </div>
          {next ? <Link className={primaryButton} href={`/dashboard/validation/${next.claimId}`}>Review next session</Link> : null}
        </div>
        {waiting === 0 ? (
          <p className="mt-4 text-sm">You&apos;re all caught up.</p>
        ) : (
          <ul className="mt-5 divide-y divide-line border-t border-line">
            {data.needsReview.map((item) => (
              <li key={item.claimId}>
                <Link className="flex min-h-16 items-center gap-3 py-3" href={`/dashboard/validation/${item.claimId}`}>
                  <Avatar name={item.athleteName} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{item.athleteName}</span>
                    <span className="block truncate text-xs text-muted">{item.prescriptionTitle} · {formatTrainingDate(item.scheduledDate)}</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">{formatDistance(item.actualDistanceM)}</span>
                  <span aria-hidden="true" className="text-muted">→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="athletes-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold" id="athletes-heading">Athletes</h2>
          <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent" href="/dashboard/coaching/athletes">All athletes →</Link>
        </div>
        {data.athletes.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Athletes appear here once they choose you as their coach and you publish a program.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface">
            {data.athletes.map((athlete) => {
              const trend = insights.summaries.find((summary) => summary.athlete.id === athlete.athleteId);
              return (
                <li key={athlete.athleteId}>
                  <Link className="grid items-center gap-4 p-4 sm:p-5 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]" href={`/dashboard/coaching/athletes/${athlete.athleteId}`}>
                    <span className="flex min-w-0 items-center gap-3">
                      <Avatar name={athlete.athleteName} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{athlete.athleteName}</span>
                        <span className="block truncate text-xs text-muted">{athlete.raceName ?? "No active race goal"}</span>
                        <span className="block text-xs text-muted">{athlete.currentWeekNumber ? `Week ${athlete.currentWeekNumber}` : "No current week"}</span>
                      </span>
                    </span>
                    <ComplianceBar counts={athlete.compliance} />
                    {trend ? <WeekTrend summary={trend} /> : <span />}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {insights.hasMore ? <p className="mt-3 rounded-xl bg-warn-soft p-3 text-sm text-warn">Weekly distance covers only the most recent programs.</p> : null}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="missed-heading">
          <h2 className="text-base font-semibold" id="missed-heading">Missed training</h2>
          {data.missed.length === 0 ? <p className="mt-3 text-sm text-muted">No missed sessions.</p> : (
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {data.missed.map((item) => (
                <li key={`${item.programId}-${item.prescriptionTitle}-${item.scheduledDate}`}>
                  <Link className="flex min-h-14 items-center justify-between gap-3 py-3" href={`/dashboard/training/${item.programId}`}>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{item.athleteName}</span>
                      <span className="block truncate text-xs text-muted">{item.prescriptionTitle}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-danger">{formatTrainingDate(item.scheduledDate)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="programs-heading">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold" id="programs-heading">Programs</h2>
            <Link className="text-sm font-semibold text-accent" href="/dashboard/training">Manage training →</Link>
          </div>
          {data.programs.length === 0 ? <p className="mt-3 text-sm text-muted">No published programs yet.</p> : (
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {data.programs.map((program) => (
                <li key={program.id}>
                  <Link className="block py-3" href={`/dashboard/training/${program.id}`}>
                    <span className="block truncate text-sm font-semibold">{program.name}</span>
                    <span className="mb-2 block truncate text-xs text-muted">{program.athleteName} · {program.raceName} · {program.prescribedSessions} sessions</span>
                    <ComplianceBar counts={program.compliance} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
