import Link from "next/link";

import {
  formatActivityDate,
  formatDistance,
  formatDuration,
  formatPace,
  formatSportType,
} from "@/src/features/activities/format";
import type { ActivityWithClaimUsage } from "@/src/features/activities/queries";

export function ActivitySummary({ activity }: { activity: ActivityWithClaimUsage }) {
  return (
    <Link
      className="block rounded-2xl bg-surface p-5 border border-line hover:border-accent"
      href={`/dashboard/activities/${activity.id}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-accent">
            {formatSportType(activity.sport_type)}
          </p>
          <h2 className="mt-1 break-words text-lg font-semibold text-ink">{activity.name}</h2>
          <p className="mt-1 text-sm text-muted">{formatActivityDate(activity.started_at)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
          <span className="rounded-full bg-sunken px-3 py-1 text-xs font-semibold text-muted">
            {activity.source}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              activity.claimUsage?.status === "SUBMITTED"
                ? "bg-accent-soft text-accent"
                : activity.claimUsage?.status === "DRAFT"
                  ? "bg-warn-soft text-warn"
                  : "bg-sunken text-ink"
            }`}
          >
            {activity.claimUsage?.status === "SUBMITTED"
              ? "Submitted as evidence"
              : activity.claimUsage?.status === "DRAFT"
                ? "Used in draft claim"
                : "Available"}
          </span>
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-5">
        <div><dt className="text-muted">Distance</dt><dd className="font-semibold">{formatDistance(activity.distance_m)}</dd></div>
        <div><dt className="text-muted">Duration</dt><dd className="font-semibold">{formatDuration(activity.duration_sec)}</dd></div>
        <div><dt className="text-muted">Pace</dt><dd className="font-semibold">{activity.sport_type === "RUNNING" ? formatPace(activity.distance_m, activity.duration_sec) : "—"}</dd></div>
        <div><dt className="text-muted">Average HR</dt><dd className="font-semibold">{activity.average_hr_bpm ? `${activity.average_hr_bpm} bpm` : "—"}</dd></div>
        <div><dt className="text-muted">RPE</dt><dd className="font-semibold">{activity.rpe ?? "—"}</dd></div>
      </dl>
      {activity.notes ? <p className="mt-4 line-clamp-2 border-t border-line pt-4 text-sm text-muted">{activity.notes}</p> : null}
    </Link>
  );
}
