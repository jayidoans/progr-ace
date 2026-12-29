import { notFound } from "next/navigation";

import { getAdminPasswordStatus, getAdminStravaStatus, getAdminUser } from "@/src/features/admin/queries";
import { allowStravaForUser, disconnectStravaForUser, revokeStravaForUser } from "@/src/features/admin/strava-actions";
import { stravaAccessActions } from "@/src/features/strava/access-state";
import { ResetPasswordForm } from "@/src/features/admin/reset-password-form";
import { requireAuthenticatedSession } from "@/src/features/auth/session";
import { isDemoDeployment } from "@/src/features/demo/server";
import { PageHeader } from "@/src/features/ui/kit";
import { formatWibDateTime } from "@/src/lib/format-time";

const messages: Record<string, string> = {
  allowed: "Strava connection is now available for this athlete.",
  revoked: "Strava connection permission has been removed.",
  disconnected: "Strava was disconnected. Data imported from Strava was deleted.",
};
const errors: Record<string, string> = {
  "athlete-required": "Only athletes can be given Strava access.",
  "disconnect-first": "Disconnect the existing Strava connection before removing permission.",
  "not-connected": "This user is not connected to Strava.",
  "revoke-failed": "Strava could not be disconnected. The connection was retained so you can try again.",
  "action-failed": "The Strava access change could not be completed. Please try again.",
};

export default async function AdminUserDetailPage({ params, searchParams }: { params: Promise<{ userId: string }>; searchParams: Promise<{ message?: string; error?: string }> }) {
  if (isDemoDeployment()) notFound();
  const { userId } = await params;
  const user = await getAdminUser(userId);
  const [strava, passwordChangeRequired, query, session] = await Promise.all([
    getAdminStravaStatus(userId), getAdminPasswordStatus(userId), searchParams,
    requireAuthenticatedSession(`/dashboard/admin/users/${userId}`),
  ]);
  const hasAthleteRole = user.roles.includes("ATHLETE");
  const actions = stravaAccessActions({ isAthlete: hasAthleteRole, allowed: strava.permissionAllowed, connectionStatus: strava.connectionStatus });

  return <div className="mx-auto max-w-3xl space-y-6">
    <PageHeader back={{ href: "/dashboard/admin/users", label: "Manage users" }} description={user.email ?? "No email available"} title={user.fullName ?? "Unnamed user"} />
    {query.message && messages[query.message] ? <p className="rounded-xl bg-accent-soft p-3 text-sm text-accent">{messages[query.message]}</p> : null}
    {query.error && errors[query.error] ? <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{errors[query.error]}</p> : null}
    <section className="rounded-2xl bg-surface p-5 border border-line"><h2 className="text-base font-semibold">Account</h2><dl className="mt-4 space-y-3 text-sm"><div><dt className="text-muted">Full name</dt><dd className="break-words font-semibold">{user.fullName ?? "Not provided"}</dd></div><div><dt className="text-muted">Email</dt><dd className="break-all font-semibold">{user.email ?? "Not available"}</dd></div><div><dt className="text-muted">Password status</dt><dd className="font-semibold">{passwordChangeRequired ? "Password change required" : "Current"}</dd></div></dl>{session.user.id !== userId ? <ResetPasswordForm userId={userId} /> : <p className="mt-5 text-sm text-muted">Use Change My Password in your Profile for your own account.</p>}</section>
    <section className="rounded-2xl bg-surface p-5 border border-line"><h2 className="text-base font-semibold">Access roles</h2><div className="mt-4 flex flex-wrap gap-2">{user.roles.length ? user.roles.map((role) => <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent" key={role}>{role}</span>) : <p className="text-sm text-muted">No roles assigned.</p>}</div></section>
    <section className="rounded-2xl bg-surface p-5 border border-line">
      <h2 className="text-base font-semibold">Strava Access</h2>
      <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        <div><dt className="text-muted">Permission</dt><dd className="font-semibold">{strava.permissionAllowed ? "Allowed" : "Not allowed"}</dd></div>
        <div><dt className="text-muted">Connection</dt><dd className="font-semibold">{strava.connectionStatus === "CONNECTED" ? "Connected" : strava.connectionStatus === "REAUTH_REQUIRED" ? "Reconnect required" : "Not connected"}</dd></div>
        {strava.lastSuccessfulSyncAt ? <div><dt className="text-muted">Last successful sync</dt><dd className="font-semibold">{formatWibDateTime(strava.lastSuccessfulSyncAt)}</dd></div> : null}
      </dl>
      {actions.canAllow ? <form action={allowStravaForUser.bind(null, userId)} className="mt-6"><button className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent" type="submit">Allow Strava Connection</button></form> : null}
      {actions.canRevoke ? <details className="mt-6 rounded-2xl border border-line p-4 text-sm"><summary className="cursor-pointer font-semibold">Revoke Strava Permission</summary><p className="mt-3 text-muted">This athlete will no longer be able to connect Strava. An existing connection must be disconnected first.</p><form action={revokeStravaForUser.bind(null, userId)} className="mt-4"><button className="min-h-11 rounded-xl border border-danger px-4 py-2 font-semibold text-danger" type="submit">Confirm revoke permission</button></form></details> : null}
      {actions.canDisconnect ? <details className="mt-6 rounded-2xl border border-line p-4 text-sm"><summary className="cursor-pointer font-semibold">Disconnect Strava</summary><p className="mt-3 text-muted">This removes the user&apos;s Strava connection. Data imported from Strava is deleted; training history and the athlete&apos;s own notes remain. Permission stays allowed until you revoke it separately.</p><form action={disconnectStravaForUser.bind(null, userId)} className="mt-4"><button className="min-h-11 rounded-xl border border-danger px-4 py-2 font-semibold text-danger" type="submit">Confirm disconnect</button></form></details> : null}
      {!hasAthleteRole ? <p className="mt-4 text-sm text-muted">Strava access is available only to athletes.</p> : null}
    </section>
  </div>;
}
