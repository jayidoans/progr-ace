import Link from "next/link";

import { summarizeCoachTrainingInsights } from "@/src/features/training-insights/coach-presentation";
import { canShowDistanceRatio, presentDistanceCoverage } from "@/src/features/training-insights/presentation";
import type { CoachTrainingInsightsSummary, ProgramTrainingInsights } from "@/src/features/training-insights/types";

function CompactTrend({ summary }: { summary: CoachTrainingInsightsSummary }) {
  if (summary.trend.length === 0) return <p className="mt-3 text-xs text-muted">No published recent weeks.</p>;
  return (
    <ul className="mt-3 grid grid-cols-4 gap-2" aria-label={`Four-week distance trend for ${summary.athlete.name ?? "athlete"}`}>
      {summary.trend.map((week) => {
        const planned = presentDistanceCoverage(week.plannedDistance);
        const actual = presentDistanceCoverage(week.actualDistance);
        const ratio = canShowDistanceRatio(week.plannedDistance, week.actualDistance)
          && week.plannedDistance.value !== null && week.actualDistance.value !== null
          ? `${Math.round((week.actualDistance.value / week.plannedDistance.value) * 100)}%`
          : actual.detail;
        return (
          <li className="min-w-0 rounded-xl bg-sunken p-2" key={week.startDate}>
            <p className="text-[10px] font-semibold text-accent">{week.startDate.slice(5)}</p>
            <p className="mt-1 truncate text-xs font-semibold text-ink">{planned.value}</p>
            <p className="mt-0.5 truncate text-xs font-semibold text-accent">{actual.value}</p>
            <p className="mt-1 truncate text-[10px] text-muted">{ratio}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function CoachTrainingInsightsOverview({
  summaries,
  hasMore,
}: {
  summaries: CoachTrainingInsightsSummary[];
  hasMore: boolean;
}) {
  const overview = summarizeCoachTrainingInsights(summaries);
  return (
    <section className="space-y-5 rounded-2xl bg-surface p-5 border border-line sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-accent">Training insights</p>
          <h2 className="mt-1 text-xl font-semibold text-ink">Current-week follow-up</h2>
          <p className="mt-1 text-sm text-muted">A bounded view of current published training and submitted running evidence.</p>
        </div>
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent" href="/dashboard/coaching/athletes">Athletes →</Link>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ["Programs shown", overview.programsShown],
          ["Athletes represented", overview.athletesRepresented],
          ["Needs review", overview.needsReview],
          ["Missed", overview.missed],
          ["Follow-up", overview.athletesRequiringFollowUp],
        ].map(([label, value]) => (
          <div className="rounded-xl bg-sunken p-3" key={label}>
            <dt className="text-[11px] font-semibold text-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      {hasMore ? <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">Showing the most recent bounded Program set. Additional Programs exist and are not included in these counts.</p> : null}

      {summaries.length === 0 ? <p className="rounded-2xl bg-sunken p-4 text-sm text-muted">No published Programs are available for Training Insights.</p> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {summaries.map((summary) => {
            const current = summary.currentWeek;
            return (
              <article className="min-w-0 rounded-2xl border border-line p-4" key={summary.program.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-ink">{summary.athlete.name ?? "Athlete"}</h3>
                    <p className="mt-1 break-words text-sm text-muted">{summary.program.name}</p>
                  </div>
                  <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent" href={`/dashboard/coaching/athletes/${summary.athlete.id}`}>View →</Link>
                </div>
                {current ? <p className="mt-3 text-sm font-semibold text-ink">Week {current.weekNumber} · {current.needsReviewCount} review · {current.missedCount} missed</p> : <p className="mt-3 text-sm text-muted">No published session in the current week.</p>}
                <CompactTrend summary={summary} />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function CoachProgramTrainingInsights({ insights }: { insights: ProgramTrainingInsights }) {
  const current = insights.currentWeek;
  const planned = current ? presentDistanceCoverage(current.plannedDistance) : null;
  const actual = current ? presentDistanceCoverage(current.actualDistance) : null;
  return (
    <section className="mt-6 border-t border-line pt-6" aria-labelledby={`coach-training-insights-${insights.program.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-accent">Training insights</p>
          <h3 className="mt-1 text-lg font-semibold text-ink" id={`coach-training-insights-${insights.program.id}`}>Current-week running distance</h3>
        </div>
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent" href={`/dashboard/training/${insights.program.id}/progress`}>Training progress →</Link>
      </div>
      {current && planned && actual ? <>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-accent-soft p-4"><dt className="text-xs font-semibold text-accent">Planned</dt><dd className="mt-1 text-2xl font-semibold text-ink">{planned.value}</dd><p className="mt-1 text-xs text-muted">{planned.detail}</p></div>
          <div className="rounded-2xl bg-accent-soft p-4"><dt className="text-xs font-semibold text-accent">Recorded</dt><dd className="mt-1 text-2xl font-semibold text-ink">{actual.value}</dd><p className="mt-1 text-xs text-muted">{actual.detail}</p></div>
        </dl>
        <p className="mt-3 text-sm font-semibold text-ink">{current.needsReviewCount} needs review · {current.missedCount} missed</p>
      </> : <p className="mt-4 rounded-2xl bg-sunken p-4 text-sm text-muted">No published session is scheduled in the current UTC calendar week.</p>}
    </section>
  );
}
