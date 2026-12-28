import Link from "next/link";
import { isDemoDeployment } from "@/src/features/demo/server";

import { deleteActivity } from "@/src/features/activities/actions";
import { StravaActivityContextForm } from "@/src/features/activities/components/strava-activity-context-form";
import {
  formatActivityDate,
  formatDistance,
  formatDuration,
  formatPace,
  formatSportType,
} from "@/src/features/activities/format";
import { getActivity } from "@/src/features/activities/queries";

export default async function ActivityDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const [{ id }, feedback] = await Promise.all([params, searchParams]);
  const activity = await getActivity(id);
  const demoMode = isDemoDeployment();
  const isSubmittedEvidence = activity.claimUsage?.status === "SUBMITTED";
  const metrics = [
    ["Distance", formatDistance(activity.distance_m)],
    ["Duration", formatDuration(activity.duration_sec)],
    ["Pace", activity.sport_type === "RUNNING" ? formatPace(activity.distance_m, activity.duration_sec) : "—"],
    ["Average HR", activity.average_hr_bpm ? `${activity.average_hr_bpm} bpm` : "—"],
    ["Maximum HR", activity.max_hr_bpm ? `${activity.max_hr_bpm} bpm` : "—"],
    ["Elevation gain", activity.elevation_gain_m === null ? "—" : `${activity.elevation_gain_m} m`],
    ["RPE", activity.rpe === null ? "—" : `${activity.rpe}/10`],
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <Link className="text-sm font-semibold text-accent" href="/dashboard/activities">← Activities</Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-accent">{formatSportType(activity.sport_type)} · {activity.source}</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">{activity.name}</h1>
            <p className="mt-2 text-muted">{formatActivityDate(activity.started_at)}</p>
          </div>
          {!demoMode && activity.source === "MANUAL" && !isSubmittedEvidence ? <Link className="rounded-xl border border-accent px-4 py-2 text-sm font-semibold text-accent" href={`/dashboard/activities/${activity.id}/edit`}>Edit</Link> : null}
        </div>
      </header>

      {feedback.message ? <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent" role="status">{feedback.message === "created" ? "Activity created." : feedback.message === "context-updated" ? "Training notes updated." : "Activity updated."}</p> : null}
      {feedback.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{feedback.error === "invalid-context" ? "Use an RPE from 1 to 10 and keep notes within 4,000 characters." : feedback.error === "context-update-failed" ? "Your training notes could not be updated." : "The activity could not be changed."}</p> : null}

      <section className="rounded-2xl bg-surface p-6 border border-line">
        {activity.source === "STRAVA" ? (
          <p className="mb-5 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
            Strava metrics cannot be edited. Add your own RPE and notes to describe the session.
          </p>
        ) : null}
        <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {metrics.map(([label, value]) => <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="mt-1 font-semibold text-ink">{value}</dd></div>)}
        </dl>
      </section>

      {activity.source === "STRAVA" ? (
        <section className="rounded-2xl bg-surface p-6 border border-line">
          <h2 className="text-lg font-semibold">Your Training Notes</h2>
          <p className="mt-1 text-sm text-muted">
            Add how the session felt and any useful training notes.
          </p>
          {isSubmittedEvidence ? (
            <div className="mt-5 space-y-4">
              <div>
                <p className="text-sm font-semibold text-ink">RPE</p>
                <p className="mt-1 text-sm text-ink">{activity.rpe === null ? "Not recorded" : `${activity.rpe}/10`}</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">Notes</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{activity.notes ?? "No notes recorded."}</p>
              </div>
              <p className="rounded-xl bg-sunken px-4 py-3 text-sm text-muted">
                This activity has already been submitted for review, so its RPE and notes can no longer be changed.
              </p>
            </div>
          ) : demoMode ? (
            <div className="mt-5 space-y-4">
              <div><p className="text-sm font-semibold text-ink">RPE</p><p className="mt-1 text-sm text-ink">{activity.rpe === null ? "Not recorded" : `${activity.rpe}/10`}</p></div>
              <div><p className="text-sm font-semibold text-ink">Notes</p><p className="mt-1 whitespace-pre-wrap text-sm text-ink">{activity.notes ?? "No notes recorded."}</p></div>
            </div>
          ) : (
            <div className="mt-5">
              <StravaActivityContextForm activity={activity} />
            </div>
          )}
        </section>
      ) : (
        <section className="rounded-2xl bg-surface p-6 border border-line">
          <h2 className="text-lg font-semibold">Training notes</h2>
          <p className="mt-3 whitespace-pre-wrap text-sm text-ink">{activity.notes ?? "No notes added yet."}</p>
        </section>
      )}

      <section className="rounded-2xl bg-surface p-6 border border-line">
        <h2 className="text-lg font-semibold">Training session use</h2>
        <p className="mt-2 text-sm text-ink">
          {activity.claimUsage?.status === "SUBMITTED"
            ? "This activity was submitted with a training session and can no longer be changed."
            : activity.claimUsage?.status === "DRAFT"
              ? "This activity is part of a saved draft and can still be edited."
              : "Available to add to a training session."}
        </p>
        {activity.claimUsage ? <Link className="mt-3 inline-flex text-sm font-semibold text-accent" href={`/dashboard/claims/${activity.claimUsage.claimId}`}>View training session</Link> : null}
      </section>

      {!demoMode && activity.source === "MANUAL" && !activity.claimUsage ? <form action={deleteActivity} className="border-t border-line pt-6"><input name="activityId" type="hidden" value={activity.id} /><button className="rounded-xl border border-danger-line px-4 py-2 text-sm font-semibold text-danger hover:bg-danger-soft" type="submit">Delete activity</button><p className="mt-2 text-xs text-muted">Deletion is permanent.</p></form> : null}
    </div>
  );
}
