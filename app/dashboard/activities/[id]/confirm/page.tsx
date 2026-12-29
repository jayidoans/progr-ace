import { notFound } from "next/navigation";

import { confirmStravaActivity } from "@/src/features/activities/actions";
import { RunNumbersFields } from "@/src/features/activities/components/run-numbers-fields";
import { formatActivityDate } from "@/src/features/activities/format";
import { getActivity } from "@/src/features/activities/queries";
import { prescriptionIdSchema } from "@/src/features/claims/schemas";
import { StravaAttribution } from "@/src/features/strava/components/strava-attribution";
import { PageHeader, primaryButton } from "@/src/features/ui/kit";

export default async function ConfirmStravaRunPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ prescription?: string; error?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const activity = await getActivity(id);
  if (activity.source !== "STRAVA" || activity.strava_redacted_at) notFound();
  const prescription = prescriptionIdSchema.safeParse(query.prescription);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        back={{ href: `/dashboard/activities/${activity.id}`, label: "Activity" }}
        description="Check the numbers, add how hard it felt, then save."
        title="Confirm your run"
      />
      {query.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">Enter a distance, a duration and an RPE from 1 to 10.</p> : null}
      <form action={confirmStravaActivity} className="space-y-4 rounded-2xl border border-line bg-surface p-6">
        <div>
          <p className="font-semibold">{activity.name}</p>
          <p className="text-sm text-muted">{formatActivityDate(activity.started_at)}</p>
          <StravaAttribution activity={activity} />
        </div>
        <input name="activityId" type="hidden" value={activity.id} />
        {prescription.success ? <input name="prescriptionId" type="hidden" value={prescription.data} /> : null}
        {activity.average_hr_bpm ? (
          <p className="rounded-xl bg-sunken px-4 py-3 text-sm">
            <span className="font-semibold tabular-nums">Heart rate: average {activity.average_hr_bpm} bpm{activity.max_hr_bpm ? `, max ${activity.max_hr_bpm} bpm` : ""}.</span>
            <span className="block text-muted">A guide for your effort rating. Only you see it, and it is not saved with your run.</span>
          </p>
        ) : null}
        <RunNumbersFields distanceM={activity.distance_m} durationSec={activity.duration_sec} />
        <label className="block text-sm font-semibold">Notes <span className="font-normal text-muted">(optional)</span>
          <textarea className="mt-2 min-h-24 w-full rounded-xl border border-line-strong px-3 py-2 font-normal" maxLength={4000} name="notes" />
        </label>
        <p className="text-sm text-muted">Saving keeps these numbers and the Strava link in your training record. A coach who reviews a session you attach it to can see them.</p>
        <button className={primaryButton} type="submit">Confirm and save</button>
      </form>
    </div>
  );
}
