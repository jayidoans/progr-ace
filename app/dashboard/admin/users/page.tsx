import Link from "next/link";
import { notFound } from "next/navigation";

import { filterAdminUsers } from "@/src/features/admin/directory";
import { getAdminUsers } from "@/src/features/admin/queries";
import { adminRoleBadgeClass, summarizeAdminUsers } from "@/src/features/admin/summary";
import { isDemoDeployment } from "@/src/features/demo/server";
import { Avatar } from "@/src/features/coaching/components/coach-ui";
import { InsightCard, outlineButton, PageHeader, ProgressRing } from "@/src/features/ui/kit";

export default async function AdminUsersPage({ searchParams }: {
  searchParams: Promise<{ search?: string }>;
}) {
  if (isDemoDeployment()) notFound();
  const [users, params] = await Promise.all([getAdminUsers(), searchParams]);
  const search = typeof params.search === "string" ? params.search.slice(0, 100) : "";
  const results = filterAdminUsers(users, search);
  const summary = summarizeAdminUsers(users);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        action={<a className={outlineButton} href="/api/admin/research-survey.csv">Export survey CSV</a>}
        description="Accounts and their access roles."
        title="Manage users"
      />

      <section aria-label="User account summary" className="grid gap-4 sm:grid-cols-3">
        <InsightCard label="Accounts" value={summary.accounts} detail={`${summary.coaches} coaches`} />
        <InsightCard label="Athletes" value={summary.athletes} />
        <InsightCard label="Strava connected" value={summary.stravaConnectedAthletes} detail={`of ${summary.athletes} athletes`}>
          {summary.athletes ? <ProgressRing ratio={summary.stravaConnectedAthletes / summary.athletes} size="h-16 w-16" /> : null}
        </InsightCard>
      </section>

      <section>
        <form action="/dashboard/admin/users" className="flex flex-col gap-3 sm:flex-row sm:items-end" method="get" role="search">
          <label className="min-w-0 flex-1 text-sm font-semibold text-ink">Search by name or email
            <input className="mt-2 min-h-11 w-full rounded-xl border border-line-strong px-3 font-normal" defaultValue={search} maxLength={100} name="search" type="search" />
          </label>
          <button className="min-h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent hover:opacity-90" type="submit">Search</button>
        </form>
        <h2 className="mt-6 text-base font-semibold">Registered users</h2>
        {results.length === 0 ? (
          <p className="mt-4 text-sm text-muted">{users.length ? "No users match your search." : "No registered users are available."}</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
            {results.map((user) => (
              <li key={user.userId}>
                <Link className="flex flex-wrap items-center gap-3 p-4" href={`/dashboard/admin/users/${user.userId}`}>
                  <Avatar name={user.fullName ?? user.email ?? "?"} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{user.fullName ?? "Unnamed user"}</span>
                    <span className="block truncate text-xs text-muted">{user.email ?? "No email available"}</span>
                  </span>
                  <span className="flex flex-wrap gap-1.5">
                    {user.roles.length === 0 ? (
                      <span className="text-xs text-muted">No roles</span>
                    ) : user.roles.map((role) => (
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${adminRoleBadgeClass(role, user.stravaConnected)}`} key={role}>
                        {role}
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
