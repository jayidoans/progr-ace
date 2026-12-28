import Link from "next/link";

export default function AccountAccessUnavailablePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <section className="w-full max-w-md rounded-2xl bg-surface p-6 border border-line sm:p-8">
        <p className="text-sm font-semibold text-accent">ProgrACE</p>
        <h1 className="mt-2 text-2xl font-semibold text-ink tracking-tight">Service temporarily unavailable</h1>
        <p className="mt-3 text-sm text-muted">
          We couldn&apos;t verify your account security status. Your password has not been changed.
          Please try again in a moment.
        </p>
        <Link
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 py-2.5 font-semibold text-on-accent hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2"
          href="/dashboard"
        >
          Try again
        </Link>
      </section>
    </main>
  );
}
