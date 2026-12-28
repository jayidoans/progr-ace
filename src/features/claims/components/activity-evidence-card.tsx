import {
  formatActivityDate,
  formatDistance,
  formatDuration,
  formatPace,
  formatSportType,
} from "@/src/features/activities/format";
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
  return (
    <article className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-line p-3 sm:p-4">
      <div className="flex items-start gap-3">
        {control}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-accent">
                {formatSportType(activity.sport_type)}
              </p>
              <h3 className="mt-1 break-words font-semibold text-ink">{activity.name}</h3>
              <p className="mt-1 text-sm text-muted">
                {formatActivityDate(activity.started_at)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {proximityLabel ? (
                <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent">
                  {proximityLabel}
                </span>
              ) : null}
              <span className="rounded-full bg-sunken px-2.5 py-1 text-xs font-semibold text-muted">
                {activity.source}
              </span>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
            {activity.distance_m !== null ? (
              <div>
                <dt className="text-muted">Distance</dt>
                <dd className="font-semibold">{formatDistance(activity.distance_m)}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-muted">Duration</dt>
              <dd className="font-semibold">{formatDuration(activity.duration_sec)}</dd>
            </div>
            {activity.sport_type === "RUNNING" ? (
              <div>
                <dt className="text-muted">Pace</dt>
                <dd className="font-semibold">
                  {formatPace(activity.distance_m, activity.duration_sec)}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-muted">Average HR</dt>
              <dd className="font-semibold">
                {activity.average_hr_bpm ? `${activity.average_hr_bpm} bpm` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">RPE</dt>
              <dd className="font-semibold">{activity.rpe === null ? "—" : `${activity.rpe}/10`}</dd>
            </div>
          </dl>
          {showNote ? (
            <div className="mt-4 border-t border-line pt-3">
              <p className="text-xs font-semibold text-muted">Activity note</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink">
                {activity.notes ?? "No notes added yet."}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
