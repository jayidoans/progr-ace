import Link from "next/link";

import type { StravaWeeklyProgress } from "@/src/features/dashboard/queries";
import { formatTrainingDate } from "@/src/features/training/format";
import { CountUp } from "@/src/features/ui/count-up";

const km = (distanceM: number) => (distanceM / 1000).toLocaleString("en-GB", { maximumFractionDigits: 1 });

function hours(durationSec: number) {
  const minutes = Math.round(durationSec / 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function WeeklyStravaProgress({ progress }: { progress: StravaWeeklyProgress }) {
  const current = progress.weeks[progress.weeks.length - 1];
  const longest = Math.max(1, ...progress.weeks.map((week) => week.distanceM));
  const hasRuns = progress.weeks.some((week) => week.runs > 0);

  return (
    <section aria-labelledby="strava-heading" className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
      <h2 className="text-sm font-semibold" id="strava-heading">Running this week</h2>
      {!progress.connected && !hasRuns ? (
        <>
          <p className="mt-2 font-serif text-2xl">Your weekly running shows up here.</p>
          <p className="mt-2 text-sm text-muted">Connect Strava to bring your runs in.</p>
          <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-accent" href="/dashboard/integrations/strava">Open Strava settings →</Link>
        </>
      ) : (
        <>
          <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums"><CountUp value={km(current.distanceM)} /><span className="ml-2 text-2xl font-medium text-muted">km</span></p>
          <p className="text-sm text-muted">{current.runs} {current.runs === 1 ? "run" : "runs"} · {hours(current.durationSec)}</p>
          <ol aria-label="Running distance in the last weeks" className="mt-6 grid grid-cols-6 gap-2">
            {progress.weeks.map((week) => (
              <li className="text-center" key={week.startDate}>
                <span className="flex h-24 items-end justify-center">
                  <span aria-hidden="true" className={`pa-grow-y w-full max-w-8 rounded-t-md ${week === current ? "bg-accent" : "bg-line-strong"}`} style={{ height: `${Math.max(2, (week.distanceM / longest) * 100)}%` }} />
                </span>
                <span className="mt-1 block text-xs font-semibold tabular-nums">{km(week.distanceM)}</span>
                <span className="block text-[11px] text-muted">{formatTrainingDate(week.startDate).replace(/^\w+, /, "").replace(/ \d{4}$/, "")}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-muted">
            From Strava{progress.lastSuccessfulSyncAt ? ` · last synced ${new Date(progress.lastSuccessfulSyncAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })}` : ""} · <Link className="font-semibold text-accent" href="/dashboard/integrations/strava">Sync</Link>
          </p>
        </>
      )}
    </section>
  );
}
