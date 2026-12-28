import Link from "next/link";
import { notFound } from "next/navigation";

import { filterAdminUsers } from "@/src/features/admin/directory";
import { getAdminUsers } from "@/src/features/admin/queries";
import { adminRoleBadgeClass, summarizeAdminUsers } from "@/src/features/admin/summary";
import { isDemoDeployment } from "@/src/features/demo/server";

export default async function AdminUsersPage({ searchParams }: {
  searchParams: Promise<{ search?: string }>;
}) {
  if (isDemoDeployment()) notFound();
  const [users, params] = await Promise.all([getAdminUsers(), searchParams]);
  const search = typeof params.search === "string" ? params.search.slice(0, 100) : "";
  const results = filterAdminUsers(users, search);
  const summary = summarizeAdminUsers(users);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Manage Users</h1>
        <p className="mt-3 max-w-2xl text-muted">View registered users and their access roles in ProgrACE.</p>
        <a className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 text-sm font-semibold text-accent hover:bg-accent-soft" href="/api/admin/research-survey.csv">Export research survey CSV</a>
      </header>

      <section aria-label="User account summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Accounts", String(summary.accounts), "Total users"],
          ["Athletes", String(summary.athletes), "Users"],
          ["Coaches", String(summary.coaches), "Users"],
          ["Strava", `${summary.stravaConnectedAthletes} / ${summary.athletes}`, "Connected"],
        ].map(([label, value, detail]) => <article className="rounded-2xl bg-surface p-4 border border-line" key={label}>
          <p className="text-xs font-semibold text-muted">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
          <p className="mt-1 text-xs text-muted">{detail}</p>
        </article>)}
      </section>

      <section className="rounded-2xl bg-surface p-4 border border-line sm:p-6">
        <form action="/dashboard/admin/users" className="flex flex-col gap-3 sm:flex-row sm:items-end" method="get" role="search">
          <label className="min-w-0 flex-1 text-sm font-semibold text-ink">Search by name or email
            <input className="mt-2 min-h-11 w-full rounded-xl border border-line-strong px-3 font-normal" defaultValue={search} maxLength={100} name="search" type="search" />
          </label>
          <button className="min-h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent hover:opacity-90" type="submit">Search</button>
        </form>
        <h2 className="mt-6 text-xl font-semibold">Registered users</h2>
        {results.length === 0 ? (
          <p className="mt-4 text-sm text-muted">{users.length ? "No users match your search." : "No registered users are available."}</p>
        ) : (
          <div className="mt-5 space-y-3">
            {results.map((user) => (
              <article className="rounded-2xl border border-line p-4" key={user.userId}>
                <p className="break-words font-semibold text-ink">{user.fullName ?? "Unnamed user"}</p>
                <p className="mt-1 break-all text-sm text-muted">{user.email ?? "No email available"}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {user.roles.length === 0 ? (
                    <span className="text-sm text-muted">No roles assigned</span>
                  ) : user.roles.map((role) => (
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${adminRoleBadgeClass(role, user.stravaConnected)}`} key={role}>
                      {role}
                    </span>
                  ))}
                </div>
                <Link className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-line-strong px-3 text-sm font-semibold text-accent hover:bg-accent-soft" href={`/dashboard/admin/users/${user.userId}`}>View user</Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
