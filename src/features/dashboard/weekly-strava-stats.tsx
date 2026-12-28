import { formatDistance } from "@/src/features/activities/format";
import type { WeeklyStravaStats } from "@/src/features/dashboard/queries";
import { formatTrainingDate } from "@/src/features/training/format";

type WeeklyStravaStatsProps = {
  stats: WeeklyStravaStats | null;
};

export function WeeklyStravaStatsCard({ stats }: WeeklyStravaStatsProps) {
  if (!stats) return null;

  return (
    <section className="rounded-2xl bg-surface p-6 border border-line">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-warn">
            This week · Strava
          </p>
          <h2 className="mt-2 text-xl font-semibold text-ink">Weekly activity stats</h2>
          <p className="mt-1 text-sm text-muted">
            {formatTrainingDate(stats.weekStartDate)} – {formatTrainingDate(stats.weekEndDate)}
          </p>
        </div>
        <span className="rounded-full bg-warn-soft px-3 py-1 text-xs font-semibold text-warn">
          SYNCED EVIDENCE
        </span>
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-warn-soft p-4">
          <dt className="text-xs font-semibold text-muted">Total KM</dt>
          <dd className="mt-2 text-2xl font-semibold text-ink">
            {formatDistance(stats.runningDistanceM)}
          </dd>
          <dd className="mt-1 text-xs text-muted">Running evidence this week</dd>
        </div>
        <div className="rounded-2xl bg-sunken p-4">
          <dt className="text-xs font-semibold text-muted">
            Total activities
          </dt>
          <dd className="mt-2 text-2xl font-semibold text-ink">{stats.totalActivities}</dd>
          <dd className="mt-1 text-xs text-muted">All synced Strava activities</dd>
        </div>
        <div className="rounded-2xl bg-sunken p-4">
          <dt className="text-xs font-semibold text-muted">
            KM completion
          </dt>
          {stats.completionPercent === null || stats.targetDistanceM === null ? (
            <>
              <dd className="mt-2 text-lg font-semibold text-ink">No distance target</dd>
              <dd className="mt-1 text-xs text-muted">No measurable target this week</dd>
            </>
          ) : (
            <>
              <dd className="mt-2 text-2xl font-semibold text-ink">
                {stats.completionPercent}%
              </dd>
              <dd className="mt-1 text-xs text-muted">
                {formatDistance(stats.runningDistanceM)} of {formatDistance(stats.targetDistanceM)}
              </dd>
              <div
                aria-label="Weekly distance completion"
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={Math.min(stats.completionPercent, 100)}
                className="mt-3 h-2 overflow-hidden rounded-full bg-line"
                role="progressbar"
              >
                <div
                  className="h-full rounded-full bg-orange-500"
                  style={{ width: `${Math.min(stats.completionPercent, 100)}%` }}
                />
              </div>
            </>
          )}
        </div>
      </dl>
    </section>
  );
}
