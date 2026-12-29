import { LegalLinks } from "@/src/features/legal/legal-links";
import Link from "next/link";
import { redirect } from "next/navigation";

import { register } from "@/src/features/auth/actions";
import { authFeedback } from "@/src/features/auth/feedback";
import { isDemoDeployment } from "@/src/features/demo/server";
import { createClient } from "@/src/lib/supabase/server";
import { primaryButton } from "@/src/features/ui/kit";

type RegisterPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  if (isDemoDeployment()) {
    redirect("/login?message=Registration+is+unavailable+in+the+demonstration+environment.");
  }
  const supabase = await createClient();
  const [{ data }, params] = await Promise.all([supabase.auth.getUser(), searchParams]);

  if (data.user) {
    redirect("/dashboard");
  }
  const error = authFeedback(params.error, "error");

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <section className="w-full max-w-md rounded-2xl bg-surface p-8 border border-line">
        <div className="mb-8">
          <Link className="text-sm font-semibold text-accent" href="/">ProgrACE</Link>
          <h1 className="mt-4 font-serif text-3xl">Start with a finish line.</h1>
          <p className="mt-2 text-sm text-muted">Create your profile and start planning your training.</p>
        </div>

        {error ? (
          <p className="mb-5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}

        <form action={register} className="space-y-5">
          <label className="block text-sm font-medium text-ink">
            Full name
            <input
              autoComplete="name"
              className="mt-2 w-full rounded-xl border border-line-strong min-h-12 px-3 py-2 text-base text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft"
              maxLength={100}
              minLength={2}
              name="fullName"
              required
              type="text"
            />
          </label>

          <label className="block text-sm font-medium text-ink">
            Email
            <input
              autoComplete="email"
              className="mt-2 w-full rounded-xl border border-line-strong min-h-12 px-3 py-2 text-base text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft"
              name="email"
              required
              type="email"
            />
          </label>

          <label className="block text-sm font-medium text-ink">
            Password
            <input
              autoComplete="new-password"
              className="mt-2 w-full rounded-xl border border-line-strong min-h-12 px-3 py-2 text-base text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft"
              minLength={8}
              name="password"
              required
              type="password"
            />
          </label>

          <label className="block text-sm font-medium text-ink">
            Confirm password
            <input
              autoComplete="new-password"
              className="mt-2 w-full rounded-xl border border-line-strong min-h-12 px-3 py-2 text-base text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft"
              minLength={8}
              name="confirmPassword"
              required
              type="password"
            />
          </label>

          <p className="text-xs text-muted">
            We use your email to sign you in and to reach you about your account and training. We send no marketing.
            By registering you agree to the <Link className="font-semibold text-accent underline" href="/terms">terms</Link> and
            the <Link className="font-semibold text-accent underline" href="/privacy">privacy policy</Link>.
          </p>

          <button
            className={`${primaryButton} w-full`}
            type="submit"
          >
            Register
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Already registered?{" "}
          <Link className="font-semibold text-accent hover:opacity-80" href="/login">
            Sign in
          </Link>
        </p>
        <div className="mt-4"><LegalLinks /></div>
      </section>
    </main>
  );
}
