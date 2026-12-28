import Link from "next/link";

import { canShowDistanceRatio, presentDistanceCoverage } from "@/src/features/training-insights/presentation";
import type { CoachTrainingInsightsSummary, ProgramTrainingInsights } from "@/src/features/training-insights/types";

/** Recorded versus planned distance for the last four published weeks. */
export function WeekTrend({ summary }: { summary: CoachTrainingInsightsSummary }) {
  if (summary.trend.length === 0) return <span className="text-xs text-muted">No recent weeks.</span>;
  const weeks = summary.trend.map((week) => {
    const comparable = canShowDistanceRatio(week.plannedDistance, week.actualDistance);
    return {
      key: week.startDate,
      ratio: comparable ? week.actualDistance.value! / week.plannedDistance.value! : null,
      label: `Week of ${week.startDate}: ${presentDistanceCoverage(week.actualDistance).value} of ${presentDistanceCoverage(week.plannedDistance).value}`,
    };
  });
  const latest = summary.trend[summary.trend.length - 1];
  return (
    <span className="flex items-end gap-3">
      <span aria-label={weeks.map((week) => week.label).join(". ")} className="flex h-10 items-end gap-1" role="img">
        {weeks.map((week) => (
          <span className="relative h-full w-2.5 overflow-hidden rounded-sm bg-sunken" key={week.key} title={week.label}>
            {week.ratio === null ? null : <span className="pa-grow-y absolute inset-x-0 bottom-0 bg-accent" style={{ height: `${Math.min(week.ratio, 1) * 100}%` }} />}
          </span>
        ))}
      </span>
      <span className="text-xs tabular-nums">
        <span className="block font-semibold">{presentDistanceCoverage(latest.actualDistance).value}</span>
        <span className="block text-muted">of {presentDistanceCoverage(latest.plannedDistance).value}</span>
      </span>
    </span>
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
