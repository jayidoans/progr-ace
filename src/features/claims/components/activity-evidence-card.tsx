import {
  formatActivityDate,
  formatDistance,
  formatDuration,
  formatPace,
  formatSportType,
} from "@/src/features/activities/format";
import { StravaAttribution } from "@/src/features/strava/components/strava-attribution";
import type { Activity } from "@/src/features/activities/queries";

type ActivityEvidenceCardProps = {
  activity: Activity;
  control?: React.ReactNode;
  proximityLabel?: string;
  showNote?: boolean;
};

export function ActivityEvidenceCard({
  activity,
  control,
  proximityLabel,
  showNote = false,
}: ActivityEvidenceCardProps) {
  const details = [
    formatDuration(activity.duration_sec),
    activity.sport_type === "RUNNING" ? formatPace(activity.distance_m, activity.duration_sec) : null,
    activity.rpe === null ? null : `RPE ${activity.rpe}/10`,
  ].filter((value) => value && value !== "—");

  return (
    <article className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-start gap-3">
        {control}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="break-words text-sm font-semibold">{activity.name}</h3>
              <p className="text-xs text-muted">{formatSportType(activity.sport_type)} · {formatActivityDate(activity.started_at)} · {activity.source}</p>
              <p className="text-xs tabular-nums text-muted">{details.join(" · ")}</p>
              <StravaAttribution activity={activity} />
              {proximityLabel ? <p className="mt-1 text-xs font-semibold text-accent">{proximityLabel}</p> : null}
            </div>
            {activity.distance_m === null ? null : (
              <p className="shrink-0 text-2xl font-semibold tracking-tight tabular-nums">{formatDistance(activity.distance_m)}</p>
            )}
          </div>
          {showNote && activity.notes ? <p className="mt-3 whitespace-pre-wrap break-words border-t border-line pt-3 text-sm">{activity.notes}</p> : null}
        </div>
      </div>
    </article>
  );
}
