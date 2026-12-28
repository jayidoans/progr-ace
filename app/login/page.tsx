import Link from "next/link";
import { redirect } from "next/navigation";

import { signIn } from "@/src/features/auth/actions";
import { authFeedback } from "@/src/features/auth/feedback";
import { isDemoDeployment } from "@/src/features/demo/server";
import { createClient } from "@/src/lib/supabase/server";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    message?: string;
    next?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  if (isDemoDeployment()) redirect("/");
  const supabase = await createClient();
  const [{ data }, params] = await Promise.all([supabase.auth.getUser(), searchParams]);

  if (data.user) {
    redirect("/dashboard");
  }
  const error = authFeedback(params.error, "error");
  const message = authFeedback(params.message, "message");

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <section className="w-full max-w-md rounded-2xl bg-surface p-8 border border-line">
        <div className="mb-8">
          <p className="text-sm font-semibold text-accent">
            ProgrACE
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-ink tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm text-muted">
            Sign in to access your training dashboard.
          </p>
        </div>

        {error ? (
          <p className="mb-5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}

        {message ? (
          <p className="mb-5 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">
            {message}
          </p>
        ) : null}

        <form action={signIn} className="space-y-5">
          <input name="next" type="hidden" value={params.next ?? "/dashboard"} />

          <label className="block text-sm font-medium text-ink">
            Email
            <input
              autoComplete="email"
              className="mt-2 w-full rounded-xl border border-line-strong px-3 py-2 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft"
              name="email"
              required
              type="email"
            />
          </label>

          <label className="block text-sm font-medium text-ink">
            Password
            <input
              autoComplete="current-password"
              className="mt-2 w-full rounded-xl border border-line-strong px-3 py-2 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft"
              name="password"
              required
              type="password"
            />
          </label>

          <button
            className="w-full rounded-xl bg-accent px-4 py-2.5 font-semibold text-on-accent hover:opacity-90"
            type="submit"
          >
            Sign in
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Need an account?{" "}
          <Link className="font-semibold text-accent hover:opacity-80" href="/register">
            Register
          </Link>
        </p>
      </section>
    </main>
  );
}
