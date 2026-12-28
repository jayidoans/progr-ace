import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import { getCurrentUserRoles } from "@/src/features/auth/session";
import { YourCoach } from "@/src/features/coaching-link/your-coach";
import { getCurrentProfile } from "@/src/features/profiles/queries";
import { ChangePasswordForm } from "@/src/features/auth/change-password-form";
import { resolveTheme, THEME_STORAGE_KEY } from "@/src/features/theme/preferences";
import { ThemeToggle } from "@/src/features/theme/theme-toggle";
import { InstallPrograceControl } from "@/src/features/pwa/install-prograce-control";
import { PushNotificationControl } from "@/src/features/push/push-control";
import { getDemoEnvironment } from "@/src/features/demo/server";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ coach?: string; message?: string }> }) {
  const demo = getDemoEnvironment();
  const profile = await getCurrentProfile();
  const [params, cookieStore] = await Promise.all([searchParams, cookies()]);
  const theme = resolveTheme(cookieStore.get(THEME_STORAGE_KEY)?.value);

  if (!profile) {
    redirect("/login?next=/dashboard/profile");
  }

  const isAthlete = !demo.enabled && (await getCurrentUserRoles()).includes("ATHLETE");

  return (
    <section className="max-w-3xl">
      <h1 className="text-2xl font-semibold text-ink tracking-tight">Your profile</h1>
      <p className="mt-3 text-muted">
        Keep your profile details in one place for your race goals and training history.
      </p>

      <dl className="mt-8 grid gap-6 rounded-2xl bg-surface p-6 border border-line sm:grid-cols-2">
        <div>
          <dt className="text-xs font-semibold text-muted">Full name</dt>
          <dd className="mt-2 font-semibold text-ink">{profile.full_name ?? "Not provided"}</dd>
        </div>
        {demo.enabled ? (
          <div>
            <dt className="text-xs font-semibold text-muted">Environment</dt>
            <dd className="mt-2 font-semibold text-warn">Read-only demo account</dd>
          </div>
        ) : (
          <>
            <div>
              <dt className="text-xs font-semibold text-muted">Email</dt>
              <dd className="mt-2 font-semibold text-ink">{profile.email ?? "Not available"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">Account reference</dt>
              <dd className="mt-2 break-all font-mono text-sm text-ink">{profile.id}</dd>
            </div>
          </>
        )}
        <div>
          <dt className="text-xs font-semibold text-muted">Member since</dt>
          <dd className="mt-2 font-semibold text-ink">
            {new Intl.DateTimeFormat("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(new Date(profile.created_at))}
          </dd>
        </div>
      </dl>
      {isAthlete ? <YourCoach result={params.coach} /> : null}
      {demo.enabled ? null : (
        <section className="mt-8 rounded-2xl bg-surface p-6 border border-line">
          <h2 className="text-xl font-semibold">Change Password</h2>
          <p className="mt-2 text-sm text-muted">Choose a new password for your ProgrACE account.</p>
          {params.message === "password-changed" ? <p className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">Your password has been changed.</p> : null}
          <ChangePasswordForm />
        </section>
      )}
      <section className="mt-8 rounded-2xl bg-surface p-6 border border-line">
        <h2 className="text-xl font-semibold text-ink">Appearance</h2>
        <p className="mt-2 text-sm text-muted">Choose the display style that is most comfortable for you.</p>
        <div className="mt-5">
          <ThemeToggle initialTheme={theme} />
        </div>
      </section>
      <InstallPrograceControl />
      {demo.enabled ? null : <PushNotificationControl />}
    </section>
  );
}
