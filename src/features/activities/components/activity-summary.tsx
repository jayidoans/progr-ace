import Link from "next/link";

import {
  formatActivityDate,
  formatDistance,
  formatDuration,
  formatPace,
  formatSportType,
} from "@/src/features/activities/format";
import { StravaAttribution } from "@/src/features/strava/components/strava-attribution";
import type { ActivityWithClaimUsage } from "@/src/features/activities/queries";

export function ActivitySummary({ activity }: { activity: ActivityWithClaimUsage }) {
  const usage = activity.claimUsage?.status;
  const details = [
    formatDuration(activity.duration_sec),
    activity.sport_type === "RUNNING" ? formatPace(activity.distance_m, activity.duration_sec) : null,
    activity.source === "STRAVA" && activity.average_hr_bpm ? `${activity.average_hr_bpm} bpm` : null,
    activity.rpe ? `RPE ${activity.rpe}` : null,
  ].filter((value) => value && value !== "—");

  return (
    <div>
    <Link className="flex items-center justify-between gap-4 py-4" href={`/dashboard/activities/${activity.id}`}>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{activity.name}</span>
        <span className="block text-xs text-muted">{formatSportType(activity.sport_type)} · {formatActivityDate(activity.started_at)} · {activity.source}</span>
        <span className="block text-xs text-muted tabular-nums">{details.join(" · ")}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-2xl font-semibold tracking-tight tabular-nums">{formatDistance(activity.distance_m)}</span>
        <span className={`text-xs font-semibold ${usage === "SUBMITTED" ? "text-accent" : usage === "DRAFT" ? "text-warn" : "text-muted"}`}>
          {usage === "SUBMITTED" ? "Submitted" : usage === "DRAFT" ? "In draft" : "Available"}
        </span>
      </span>
    </Link>
    <div className="-mt-2 pb-3 empty:hidden"><StravaAttribution activity={activity} /></div>
    </div>
  );
}
