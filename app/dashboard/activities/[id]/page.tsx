import Link from "next/link";
import { outlineButton, PageHeader, primaryButton } from "@/src/features/ui/kit";
import { isDemoDeployment } from "@/src/features/demo/server";

import { deleteActivity, refillRemovedActivity } from "@/src/features/activities/actions";
import { RunNumbersFields } from "@/src/features/activities/components/run-numbers-fields";
import { StravaAttribution } from "@/src/features/strava/components/strava-attribution";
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
    ["RPE", activity.rpe === null ? "—" : `${activity.rpe}/10`],
    ...(activity.source === "STRAVA" && !activity.strava_redacted_at ? [["Average HR", activity.average_hr_bpm ? `${activity.average_hr_bpm} bpm` : "—"], ["Maximum HR", activity.max_hr_bpm ? `${activity.max_hr_bpm} bpm` : "—"]] : []),
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        action={!demoMode && activity.source === "MANUAL" && !isSubmittedEvidence ? <Link className={outlineButton} href={`/dashboard/activities/${activity.id}/edit`}>Edit</Link> : null}
        back={{ href: "/dashboard/activities", label: "Activities" }}
        description={<>{formatSportType(activity.sport_type)} · {activity.source} · {formatActivityDate(activity.started_at)}</>}
        title={activity.name}
      />

      {feedback.message ? <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent" role="status">{feedback.message === "created" ? "Activity created." : feedback.message === "confirmed" ? "Run saved to your training record." : feedback.message === "refilled" ? "Numbers saved." : "Activity updated."}</p> : null}
      {feedback.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{feedback.error === "invalid-numbers" || feedback.error === "refill-failed" ? "Enter a distance, a duration and an RPE from 1 to 10." : "The activity could not be changed."}</p> : null}

      <section className="rounded-2xl bg-surface p-6 border border-line">
        {activity.source === "STRAVA" && !activity.strava_redacted_at ? (
          <p className="mb-5 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
            This is your Strava data: only you can see it, and it is deleted after 7 days. Confirm it to keep it as your training record.
          </p>
        ) : null}
        {activity.strava_redacted_at ? <p className="mb-4 rounded-xl bg-sunken px-4 py-3 text-sm text-muted">The data from Strava for this session has been deleted. Your own notes are kept.</p> : null}
        <div className="mb-3 empty:hidden"><StravaAttribution activity={activity} /></div>
        <p className="text-6xl font-semibold tracking-tight tabular-nums">{metrics[0][1]}</p>
        <p className="mt-1 text-lg tabular-nums text-muted">{metrics[1][1]}{metrics[2][1] === "—" ? "" : ` · ${metrics[2][1]}`}</p>
        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 sm:grid-cols-4">
          {metrics.slice(3).map(([label, value]) => <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="mt-1 font-semibold tabular-nums">{value}</dd></div>)}
        </dl>
      </section>

      {activity.source === "STRAVA" && !activity.strava_redacted_at && !demoMode ? (
        <Link className={primaryButton} href={`/dashboard/activities/${activity.id}/confirm`}>Use for training</Link>
      ) : null}

      {activity.strava_redacted_at && activity.distance_m === null && !demoMode ? (
        <form action={refillRemovedActivity} className="space-y-4 rounded-2xl border border-line bg-surface p-6">
          <div>
            <h2 className="text-lg font-semibold">Enter the run again</h2>
            <p className="mt-1 text-sm text-muted">Type your own numbers from your watch to restore your training history.</p>
          </div>
          <input name="activityId" type="hidden" value={activity.id} />
          <RunNumbersFields />
          <button className={primaryButton} type="submit">Save numbers</button>
        </form>
      ) : null}

      {activity.source === "STRAVA" ? null : (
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
