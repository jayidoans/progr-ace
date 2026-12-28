"use client";

import { useActionState } from "react";

import { changeMyPassword, type PasswordActionState } from "@/src/features/auth/password-actions";

const initialState: PasswordActionState = { message: "" };

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changeMyPassword, initialState);
  return <form action={action} className="mt-5 space-y-4">
    {state.message ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{state.message}</p> : null}
    <label className="block text-sm font-semibold text-ink">New Password
      <input autoComplete="new-password" className="mt-2 min-h-11 w-full rounded-xl border border-line-strong px-3 font-normal" maxLength={72} minLength={8} name="password" required type="password" />
    </label>
    <label className="block text-sm font-semibold text-ink">Confirm New Password
      <input autoComplete="new-password" className="mt-2 min-h-11 w-full rounded-xl border border-line-strong px-3 font-normal" maxLength={72} minLength={8} name="confirmPassword" required type="password" />
    </label>
    <button className="min-h-11 rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-on-accent disabled:opacity-60" disabled={pending} type="submit">{pending ? "Changing…" : "Change Password"}</button>
  </form>;
}
