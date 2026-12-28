import type { ProgramRunningAnalytics } from "@/src/features/running-analytics/domain";
import {
  formatDistanceM,
  formatDurationSeconds,
  summarizeCoachProgramProgress,
} from "@/src/features/running-analytics/presentation";

function formatPercent(value: number | null) {
  return value === null ? "—" : `${Math.round(value)}%`;
}

export function CoachProgramStatistics({ data }: { data: ProgramRunningAnalytics }) {
  const summary = summarizeCoachProgramProgress(data);
  const maximumPercent = Math.max(
    100,
    ...summary.weeklyFulfillment.map((week) => week.actualPercent ?? 0),
  );

  return (
    <section className="mt-6 border-t border-line pt-6" aria-labelledby={`program-statistics-${data.context.programId}`}>
      <div>
        <p className="text-xs font-semibold text-accent">Running statistics</p>
        <h3 className="mt-1 text-lg font-semibold text-ink" id={`program-statistics-${data.context.programId}`}>
          Program fulfillment
        </h3>
        <p className="mt-1 text-sm text-muted">
          Based on explicit planned running distance and submitted running Activities. Duration-only sessions do not create estimated distance.
        </p>
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-accent-soft p-4">
          <dt className="text-xs font-semibold text-accent">Average weekly fulfillment</dt>
          <dd className="mt-2 text-2xl font-semibold text-ink">{formatPercent(summary.averageWeeklyFulfillmentPercent)}</dd>
          <p className="mt-1 text-xs text-muted">Completed weeks with recorded distance; current week excluded.</p>
        </div>
        <div className="rounded-2xl bg-accent-soft p-4">
          <dt className="text-xs font-semibold text-accent">Total training time</dt>
          <dd className="mt-2 text-2xl font-semibold text-ink">{formatDurationSeconds(summary.totalClaimedRunningDurationSec)}</dd>
          <p className="mt-1 text-xs text-muted">Submitted running Activities only.</p>
        </div>
        <div className="rounded-2xl bg-accent-soft p-4">
          <dt className="text-xs font-semibold text-accent">Total training distance</dt>
          <dd className="mt-2 text-2xl font-semibold text-ink">{formatDistanceM(summary.totalClaimedRunningDistanceM)}</dd>
          <p className="mt-1 text-xs text-muted">Each Activity is counted once.</p>
        </div>
      </dl>

      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="font-semibold text-ink">Weekly distance fulfillment</h4>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-ink" aria-label="Chart legend">
            <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-line-strong" />Target</span>
            <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-accent" />Actual: target reached</span>
            <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-warn" />Actual: below target</span>
          </div>
        </div>

        {summary.weeklyFulfillment.length === 0 ? (
          <p className="mt-4 rounded-xl bg-sunken px-4 py-5 text-sm text-muted">
            No explicit weekly running-distance target is available yet.
          </p>
        ) : (
          <figure className="mt-4" aria-label="Weekly planned distance target and actual fulfillment percentage">
            <div className="overflow-x-auto rounded-xl border border-line bg-sunken px-3 pb-3 pt-5">
              <div
                className="flex h-64 items-end gap-3 border-b border-line-strong"
                style={{ minWidth: `${Math.max(summary.weeklyFulfillment.length * 88, 560)}px` }}
              >
                {summary.weeklyFulfillment.map((week) => {
                  const actualHeight = week.actualPercent === null
                    ? null
                    : Math.max((week.actualPercent / maximumPercent) * 100, 1.5);
                  const achieved = week.actualPercent !== null && week.actualPercent >= 100;
                  return (
                    <div
                      className="flex h-full min-w-20 flex-1 flex-col justify-end"
                      key={week.weekId}
                      aria-label={`Week ${week.weekNumber}: target 100 percent, actual ${formatPercent(week.actualPercent)}${week.isCurrentWeek ? ", current week" : ""}`}
                    >
                      <div className="flex h-48 items-end justify-center gap-1.5">
                        <div
                          className="w-6 rounded-t bg-line-strong"
                          style={{ height: `${(100 / maximumPercent) * 100}%` }}
                          title="Target: 100%"
                        />
                        {actualHeight === null ? (
                          <div className="flex h-full w-7 items-end justify-center pb-1 text-sm font-semibold text-muted" title="No recorded distance">—</div>
                        ) : (
                          <div
                            className={`w-6 rounded-t ${achieved ? "bg-accent" : "bg-warn"}`}
                            style={{ height: `${actualHeight}%` }}
                            title={`Actual: ${formatPercent(week.actualPercent)}`}
                          />
                        )}
                      </div>
                      <div className="min-h-14 pt-2 text-center">
                        <p className="text-xs font-semibold text-ink">Week {week.weekNumber}</p>
                        <p className="mt-0.5 text-xs text-muted">{formatPercent(week.actualPercent)}</p>
                        {week.isCurrentWeek ? <p className="mt-0.5 text-[11px] font-semibold text-accent">Current</p> : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <figcaption className="mt-2 text-xs text-muted">
              Target is 100% of each week&apos;s explicit planned running distance. Missing Activity distance remains unavailable rather than zero.
            </figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}
