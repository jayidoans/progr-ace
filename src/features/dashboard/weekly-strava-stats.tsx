import Link from "next/link";

import type { StravaWeeklyProgress } from "@/src/features/dashboard/queries";
import { formatActivityDate } from "@/src/features/activities/format";
import { PoweredByStrava, StravaAttribution } from "@/src/features/strava/components/strava-attribution";
import { CountUp } from "@/src/features/ui/count-up";

const km = (distanceM: number) => (distanceM / 1000).toLocaleString("en-GB", { maximumFractionDigits: 1 });

function hours(durationSec: number) {
  const minutes = Math.round(durationSec / 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function WeeklyStravaProgress({ progress }: { progress: StravaWeeklyProgress }) {
  const { week, runs } = progress;

  return (
    <section aria-labelledby="strava-heading" className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
      <h2 className="text-sm font-semibold" id="strava-heading">Running this week</h2>
      {!progress.connected && runs.length === 0 ? (
        <>
          <p className="mt-2 font-serif text-2xl">Your weekly running shows up here.</p>
          <p className="mt-2 text-sm text-muted">Connect Strava to bring your runs in.</p>
          <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-accent" href="/dashboard/integrations/strava">Open Strava settings →</Link>
        </>
      ) : (
        <>
          <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums"><CountUp value={km(week.distanceM)} /><span className="ml-2 text-2xl font-medium text-muted">km</span></p>
          <p className="text-sm text-muted">{week.runs} {week.runs === 1 ? "run" : "runs"} · {hours(week.durationSec)}</p>
          {runs.length > 0 ? (
            <ul className="mt-5 divide-y divide-line border-t border-line">
              {runs.map((run) => (
                <li className="flex items-center justify-between gap-4 py-3" key={run.id}>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{run.name}</p>
                    <p className="text-xs text-muted">{formatActivityDate(run.started_at)}</p>
                    <StravaAttribution activity={run} />
                    {run.saved
                      ? <p className="text-xs font-semibold text-muted">Saved for training</p>
                      : <Link className="inline-flex min-h-11 items-center text-xs font-semibold text-accent" href={`/dashboard/activities/${run.id}/confirm`}>Use for training →</Link>}
                  </div>
                  {run.distance_m === null ? null : <p className="shrink-0 text-xl font-semibold tabular-nums">{km(run.distance_m)} km</p>}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-4 text-xs text-muted">
            {progress.lastSuccessfulSyncAt ? `Last synced ${new Date(progress.lastSuccessfulSyncAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })} · ` : ""}<Link className="font-semibold text-accent" href="/dashboard/integrations/strava">Sync</Link>
          </p>
          <div className="mt-1"><PoweredByStrava /></div>
        </>
      )}
    </section>
  );
}
