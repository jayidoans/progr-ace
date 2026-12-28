import { redirect } from "next/navigation";

import { DeviceSignOutForm } from "@/src/features/push/device-sign-out-form";
import { ChangePasswordForm } from "@/src/features/auth/change-password-form";
import { currentUserMustChangePassword } from "@/src/features/auth/password-queries";
import { isDemoDeployment } from "@/src/features/demo/server";

export default async function RequiredPasswordChangePage() {
  if (isDemoDeployment()) redirect("/dashboard/profile");
  if (!(await currentUserMustChangePassword())) redirect("/dashboard/profile");
  return <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
    <section className="w-full max-w-md rounded-2xl bg-surface p-6 border border-line sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Change your password</h1>
      <p className="mt-3 text-sm text-muted">Your temporary password must be replaced before you continue to ProgrACE.</p>
      <ChangePasswordForm />
      <DeviceSignOutForm className="mt-5 border-t border-line pt-5" buttonClassName="min-h-11 text-sm font-semibold text-ink" />
    </section>
  </main>;
}
