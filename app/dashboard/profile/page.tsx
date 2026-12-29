import { redirect } from "next/navigation";
import { Avatar } from "@/src/features/coaching/components/coach-ui";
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
    <section className="mx-auto max-w-3xl">
      <header className="flex items-center gap-4">
        <Avatar name={profile.full_name ?? "?"} />
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-semibold tracking-tight">{profile.full_name ?? "Your profile"}</h1>
          <p className="break-all text-sm text-muted">{demo.enabled ? "Read-only demo account" : profile.email ?? "Email not available"}</p>
        </div>
      </header>
      <p className="mt-3 text-xs text-muted">
        Member since {new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(profile.created_at))}
        {demo.enabled ? null : <> · Reference <span className="break-all font-mono">{profile.id}</span></>}
      </p>
      {isAthlete ? <YourCoach result={params.coach} /> : null}
      {demo.enabled ? null : (
        <section className="mt-8 rounded-2xl bg-surface p-6 border border-line">
          <h2 className="text-base font-semibold">Change password</h2>
          <p className="mt-2 text-sm text-muted">Choose a new password for your ProgrACE account.</p>
          {params.message === "password-changed" ? <p className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">Your password has been changed.</p> : null}
          <ChangePasswordForm />
        </section>
      )}
      <section className="mt-8 rounded-2xl bg-surface p-6 border border-line">
        <h2 className="text-base font-semibold">Appearance</h2>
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
