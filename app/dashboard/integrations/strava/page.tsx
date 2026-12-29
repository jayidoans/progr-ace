import Link from "next/link";
import { notFound } from "next/navigation";

import { stravaAccessActions } from "@/src/features/strava/access-state";

import { acceptStravaConsent, disconnectStrava, syncStravaActivities } from "@/src/features/strava/actions";
import {
  getStravaConnectionSummary,
  type StravaConnectionSummary,
} from "@/src/features/strava/queries";
import { hasCurrentStravaConsent, isCurrentAthleteStravaAllowed } from "@/src/features/strava/permission";
import { getStravaDeletions } from "@/src/features/strava/queries";
import { PoweredByStrava } from "@/src/features/strava/components/strava-attribution";
import { isDemoDeployment } from "@/src/features/demo/server";
import { PageHeader } from "@/src/features/ui/kit";
import { formatWibDate, formatWibDateTime } from "@/src/lib/format-time";

const messages: Record<string, string> = {
  connected: "Strava is connected.",
  "permission-required": "Strava is connected, but additional activity permission is required.",
  disconnected: "Strava has been disconnected and its data deleted.",
  synced: "Strava activities synchronized.",
  consented: "Thanks. You can now connect and sync Strava.",
};

const errors: Record<string, string> = {
  configuration: "Strava is not configured on this environment.",
  authentication: "An athlete account is required to manage Strava.",
  permission_denied: "Strava integration is not currently available for your account.",
  authorization_denied: "Strava authorization was cancelled.",
  invalid_state: "The Strava authorization request expired or was already used. Please try again.",
  missing_code: "Strava did not return an authorization code. Please try again.",
  token_exchange: "Strava authorization could not be completed. Please try again.",
  malformed_response: "Strava returned an unexpected response. Please try again.",
  consent_required: "Please read how ProgrACE uses Strava data and give your consent first.",
  missing_scope: "Additional Strava activity permission is required.",
  identity_conflict: "That Strava athlete is already connected to another ProgrACE account.",
  refresh_failed: "The Strava connection could not be refreshed. Please reconnect.",
  refresh_busy: "The Strava connection is being refreshed. Please try again shortly.",
  revoke_failed: "Strava could not be disconnected right now. No local credentials were removed; please retry.",
  storage_failed: "The Strava connection could not be saved. Please try again.",
  sync_busy: "A Strava synchronization is already in progress.",
  sync_limit_reached: "The limit of two Strava synchronizations for this clock hour has been reached.",
  rate_limited: "Strava rate limit reached. Please try again later.",
  reauth_required: "Strava authorization is no longer valid. Please reconnect.",
  activity_sync_failed: "Strava activities could not be synchronized. Existing evidence was preserved.",
};

function safeCount(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) return 0;
  return Number(value);
}

function syncStatusLabel(status: StravaConnectionSummary["activity_sync_status"]) {
  return {
    NEVER: "Never synced",
    SYNCING: "Syncing",
    SUCCEEDED: "Succeeded",
    FAILED: "Failed",
    RATE_LIMITED: "Rate limited",
  }[status];
}

export default async function StravaIntegrationPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    message?: string;
    created?: string;
    updated?: string;
    unchanged?: string;
    locked?: string;
  }>;
}) {
  if (isDemoDeployment()) notFound();
  const connection = await getStravaConnectionSummary();
  const [allowed, params, consented, deletions] = await Promise.all([
    isCurrentAthleteStravaAllowed(),
    searchParams,
    hasCurrentStravaConsent(),
    getStravaDeletions(),
  ]);
  const message = params.message ? messages[params.message] : undefined;
  const error = params.error ? errors[params.error] : undefined;
  const needsPermission = connection?.connection_status === "REAUTH_REQUIRED";
  const actions = stravaAccessActions({ isAthlete: true, allowed, connectionStatus: connection?.connection_status ?? null });
  const syncCounts = params.message === "synced"
    ? {
        created: safeCount(params.created),
        updated: safeCount(params.updated),
        unchanged: safeCount(params.unchanged),
        locked: safeCount(params.locked),
      }
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader description="Bring recent Strava activities in as training evidence." title="Strava" />

      {message ? (
        <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">{message}</p>
      ) : null}
      {error ? (
        <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>
      ) : null}
      {syncCounts ? (
        <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-accent-soft p-4 text-sm text-accent sm:grid-cols-4">
          <div><dt>Created</dt><dd className="font-semibold">{syncCounts.created}</dd></div>
          <div><dt>Updated</dt><dd className="font-semibold">{syncCounts.updated}</dd></div>
          <div><dt>Unchanged</dt><dd className="font-semibold">{syncCounts.unchanged}</dd></div>
          <div><dt>Skipped</dt><dd className="font-semibold">{syncCounts.locked}</dd></div>
        </dl>
      ) : null}

      {!consented && (allowed || connection) ? (
        <section aria-labelledby="consent-heading" className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="text-lg font-semibold" id="consent-heading">Before you {connection ? "sync again" : "connect"}</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
            <li><strong>What we collect:</strong> your Strava ID and name, and for recent activities the name, type, time, distance, duration, heart rate, visibility and device. No elevation, maps or locations. Heart rate is only a guide for your effort rating.</li>
            <li><strong>How:</strong> from the Strava API, when you press Sync.</li>
            <li><strong>Who sees it:</strong> what we fetch is shown only to you.</li>
            <li><strong>How long:</strong> it is deleted within 7 days.</li>
            <li><strong>Runs you confirm:</strong> if you use a run for training, its distance, duration, date and Strava link become your training record. It is kept, and a coach reviewing that session can see it. Heart rate is not saved with it.</li>
            <li><strong>Withdraw or delete:</strong> press Disconnect Strava at any time, or remove ProgrACE in Strava. We delete the data and confirm it on this page. You can also contact support.</li>
          </ul>
          <form action={acceptStravaConsent} className="mt-4 space-y-3">
            <label className="flex items-start gap-3 text-sm">
              <input className="mt-1" name="consent" required type="checkbox" value="yes" />
              <span>I agree that ProgrACE collects and uses my Strava data as described here and in the <Link className="font-semibold text-accent underline" href="/privacy">privacy policy</Link>.</span>
            </label>
            <button className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90" type="submit">I agree</button>
          </form>
        </section>
      ) : null}

      <section className="rounded-2xl bg-surface p-6 border border-line">
        <p className="mb-4 text-sm text-muted">Permission: <span className="font-semibold">{allowed ? "Allowed" : "Not allowed"}</span></p>
        {!allowed && !connection ? <p className="mb-4 rounded-xl bg-sunken p-3 text-sm text-ink">Strava integration is not currently available for your account.</p> : null}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div>
            <p className="text-sm font-semibold text-muted">Connection status</p>
            <h2 className="mt-1 text-3xl font-semibold tracking-tight">
              {connection ? (needsPermission ? "Permission required" : "Connected") : "Not connected"}
            </h2>
            {connection ? (
              <div className="mt-3 space-y-1 text-sm text-muted">
                <p>Strava athlete: {connection.strava_display_name ?? connection.strava_athlete_id}</p>
                <p>Connected: {formatWibDate(connection.connected_at)}</p>
                <p>Activity sync: {syncStatusLabel(connection.activity_sync_status)}</p>
                <p>
                  Last successful sync:{" "}
                  {connection.last_successful_sync_at
                    ? formatWibDateTime(connection.last_successful_sync_at)
                    : "Never"}
                </p>
              </div>
            ) : (
              <p className="mt-3 max-w-xl text-sm text-muted">
                {allowed ? "Connect Strava to see your recent runs. You choose which ones to save for training." : "Ask an administrator if you need Strava access."}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:items-end">
            {actions.canConnect && consented ? (
              <a className="self-start sm:self-end" href="/api/strava/connect">
                {/* Official Strava artwork, shown unmodified at 48px (brand guidelines 1.1). */}
                {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, nothing to optimise */}
                <img alt="Connect with Strava" className="h-12 w-auto" height={48} src="/strava/connect-with-strava-orange.svg" />
              </a>
            ) : null}
            {actions.canSync && consented ? (
              <form action={syncStravaActivities}>
                <button
                  className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90"
                  type="submit"
                >
                  Sync recent activities
                </button>
              </form>
            ) : null}
            {connection ? (
              <form action={disconnectStrava}>
                <button
                  className="rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink hover:bg-sunken"
                  type="submit"
                >
                  Disconnect Strava
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </section>

      <div className="space-y-2 text-xs text-muted">
        <p>What we fetch from Strava is visible only to you and deleted within 7 days. Disconnecting deletes it immediately, including numbers you confirmed from Strava.</p>
        {deletions[0] ? (
          <p role="status">Confirmation: your Strava data was deleted on {new Date(deletions[0].completed_at).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" })} ({deletions[0].removed_count} {deletions[0].removed_count === 1 ? "activity" : "activities"}).</p>
        ) : null}
        <p>
          <a className="underline" href="https://www.strava.com/settings/apps" rel="noreferrer" target="_blank">Manage apps in your Strava account</a>
          {" · "}<a className="underline" href="/api/account/export">Download my data</a>
          {" · "}<Link className="underline" href="/privacy">Privacy</Link>
        </p>
        <PoweredByStrava />
      </div>
    </div>
  );
}
