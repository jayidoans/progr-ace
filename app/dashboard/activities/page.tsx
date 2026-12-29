import Link from "next/link";
import { outlineButton, PageHeader, primaryButton } from "@/src/features/ui/kit";
import { getApplicationToday, getDemoEnvironment } from "@/src/features/demo/server";
import { DemoStravaSyncButton } from "@/src/features/demo/demo-strava-sync-button";

import { ActivityHistory } from "@/src/features/activities/components/activity-history";
import { getActivities } from "@/src/features/activities/queries";
import { syncStravaActivities } from "@/src/features/strava/actions";
import { availableActivitySyncsThisHour } from "@/src/features/strava/activity-sync";
import { PoweredByStrava } from "@/src/features/strava/components/strava-attribution";
import { LocalSyncTime } from "@/src/features/strava/components/local-sync-time";
import { isCurrentAthleteStravaAllowed } from "@/src/features/strava/permission";
import { getOptionalStravaConnectionSummary, isCurrentUserAthlete } from "@/src/features/strava/queries";

const messages: Record<string, string> = {
  deleted: "Activity deleted.",
  "strava-synced": "Strava activities synchronized.",
};

const errors: Record<string, string> = {
  "invalid-activity": "That activity could not be found.",
  sync_busy: "A Strava synchronization is already in progress.",
  sync_limit_reached: "You have used both Strava synchronizations available for this clock hour.",
  rate_limited: "Strava rate limit reached. Please try again later.",
  reauth_required: "Reconnect Strava before synchronizing activities.",
  activity_sync_failed: "Strava activities could not be synchronized. Existing evidence was preserved.",
  permission_denied: "Strava integration is not currently available for your account.",
};

export default async function ActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const params = await searchParams;
  const demoMode = getDemoEnvironment().enabled;
  const [activities, stravaConnection] = await Promise.all([
    getActivities(),
    getOptionalStravaConnectionSummary(),
  ]);
  const stravaAllowed = await isCurrentUserAthlete() ? await isCurrentAthleteStravaAllowed() : false;
  const availableSyncs = stravaConnection
    ? availableActivitySyncsThisHour({
        hourStartedAt: stravaConnection.activity_sync_hour_started_at,
        attemptCount: stravaConnection.activity_sync_attempt_count,
      })
    : 2;
  const canSync = stravaAllowed && stravaConnection?.connection_status === "CONNECTED" && availableSyncs > 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader description="Your runs and other training, ready to use as evidence." title="Activities" />
      <div>
        {demoMode ? <DemoStravaSyncButton /> : <div className="flex flex-wrap items-start gap-3">
          <Link
            className={primaryButton}
            href="/dashboard/activities/new"
          >
            Add manual activity
          </Link>
          {stravaAllowed && stravaConnection?.connection_status === "CONNECTED" ? (
            <form action={syncStravaActivities}>
              <input name="returnTo" type="hidden" value="activities" />
              <button
                className="min-h-11 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-warn"
                disabled={!canSync}
                type="submit"
              >
                Sync from Strava
              </button>
            </form>
          ) : stravaAllowed ? (
            <Link
              className={outlineButton}
              href="/dashboard/integrations/strava"
            >
              {stravaConnection ? "Reconnect Strava" : "Connect Strava"}
            </Link>
          ) : <p className="w-full rounded-xl bg-sunken px-3 py-2 text-center text-xs text-muted">Strava is not available for this account.</p>}
          {stravaConnection ? (
            <div className="basis-full text-xs leading-5 text-muted">
              <p>
                Last sync:{" "}
                {stravaConnection.last_sync_attempt_at
                  ? <LocalSyncTime value={stravaConnection.last_sync_attempt_at} />
                  : "Never"}
              </p>
              <p>Available this hour: {availableSyncs} of 2</p>
            </div>
          ) : stravaAllowed ? (
            <p className="w-full text-center text-xs leading-5 text-muted">
              Connect Strava to see your recent runs. You choose which runs to save for training.
            </p>
          ) : null}
        </div>}
      </div>

      {params.message ? <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent" role="status">{messages[params.message] ?? "Activity saved."}</p> : null}
      {params.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{errors[params.error] ?? "The activity request failed."}</p> : null}

      <ActivityHistory activities={activities} today={getApplicationToday()} />
      {activities.some((activity) => activity.source === "STRAVA") ? <PoweredByStrava /> : null}
    </div>
  );
}
