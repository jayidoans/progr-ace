import Image from "next/image";
import Link from "next/link";

import { formatDistance } from "@/src/features/activities/format";
import { getCurrentSession } from "@/src/features/auth/session";
import { DemoEntry } from "@/src/features/demo/demo-entry";
import { isDemoDeployment } from "@/src/features/demo/server";
import { getHomepageActions } from "@/src/features/home/presentation";
import { formatTrainingDate } from "@/src/features/training/format";
import { getHomepageTrainingPrograms } from "@/src/features/training/queries";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ demoError?: string }>;
}) {
  if (isDemoDeployment()) {
    const params = await searchParams;
    return <DemoEntry error={params.demoError} />;
  }
  const { user } = await getCurrentSession();
  const programs = user ? await getHomepageTrainingPrograms() : [];
  const actions = getHomepageActions(Boolean(user));

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link aria-label="ProgrACE home" className="min-w-0" href="/">
            <Image
              alt="ProgrACE — Train Today. Go Further."
              className="h-auto w-36 rounded-lg bg-white p-1 sm:w-52"
              height={724}
              priority
              src="/prograce-logo.png"
              width={2172}
            />
          </Link>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {user ? (
              <Link
                className="inline-flex min-h-11 items-center rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-on-accent hover:opacity-90 sm:px-4"
                href={actions.header.href}
              >
                {actions.header.label}
              </Link>
            ) : (
              <>
                <Link
                  className="inline-flex min-h-11 items-center rounded-xl px-2 py-2 text-sm font-semibold text-ink hover:bg-sunken sm:px-3"
                  href="/login"
                >
                  Sign in
                </Link>
                <Link
                  className="inline-flex min-h-11 items-center rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-on-accent hover:opacity-90 sm:px-4"
                  href="/register"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="border-b border-line">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:py-36">
            <p className="text-sm font-semibold text-muted">ProgrACE</p>
            <h1 className="mt-5 max-w-4xl text-2xl font-semibold sm:text-6xl lg:text-7xl tracking-tight">
              Train with purpose.
              <span className="block text-accent">Progress with evidence.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted sm:text-xl">
              Follow structured training, record your effort, and move consistently toward your race goal.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-6 py-3 font-semibold text-on-accent hover:opacity-90"
                href={actions.primary.href}
              >
                {actions.primary.label}
              </Link>
              <Link
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-line-strong px-6 py-3 font-semibold text-ink hover:bg-sunken"
                href={actions.secondary.href}
              >
                {actions.secondary.label}
              </Link>
            </div>
          </div>
        </section>

        <section>
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-accent">Structured progress</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">Available Training Programs</h2>
              <p className="mt-3 text-muted">
                Explore structured training programs built around your race goals.
              </p>
            </div>

            {!user ? (
              <div className="mt-8 rounded-2xl bg-surface p-6 border border-line sm:p-8">
                <h3 className="text-lg font-semibold">Sign in to view training programs</h3>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                  Sign in to see the programs available for your training.
                </p>
                <Link className="mt-5 inline-flex min-h-11 items-center font-semibold text-accent" href="/login">
                  Sign in to ProgrACE →
                </Link>
              </div>
            ) : programs.length === 0 ? (
              <div className="mt-8 rounded-2xl bg-surface p-6 text-sm text-muted border border-line">
                No training programs are available for your account yet.
              </div>
            ) : (
              <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {programs.map((program) => (
                  <article
                    className="flex min-w-0 flex-col rounded-2xl bg-surface p-5 border border-line"
                    key={program.id}
                  >
                    <p className="text-xs font-semibold text-accent">Published program</p>
                    <h3 className="mt-2 break-words text-xl font-semibold">{program.name}</h3>
                    <p className="mt-3 text-sm font-semibold text-ink">
                      {program.race_goal.race.name} · {formatDistance(program.race_goal.race.distance_m)}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {formatTrainingDate(program.start_date)} – {formatTrainingDate(program.end_date)}
                    </p>
                    <Link
                      className="mt-6 inline-flex min-h-11 items-center font-semibold text-accent"
                      href={`/dashboard/training/${program.id}`}
                    >
                      View Program →
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">
        © ProgrACE · Train today. Go further.
      </footer>
    </div>
  );
}
