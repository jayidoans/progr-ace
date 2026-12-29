import { LegalLinks } from "@/src/features/legal/legal-links";
import Image from "next/image";
import Link from "next/link";

import { formatDistance } from "@/src/features/activities/format";
import { getCurrentSession } from "@/src/features/auth/session";
import { DemoEntry } from "@/src/features/demo/demo-entry";
import { isDemoDeployment } from "@/src/features/demo/server";
import { getHomepageActions } from "@/src/features/home/presentation";
import { formatTrainingDate } from "@/src/features/training/format";
import { outlineButton, primaryButton, ProgressRing } from "@/src/features/ui/kit";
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
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
                Train with purpose.
                <span className="block text-accent">Progress with evidence.</span>
              </h1>
              <p className="mt-6 max-w-xl font-serif text-xl text-muted">
                Follow a plan from your coach or start your own, record each run, and see exactly how close you got.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link className={primaryButton} href={actions.primary.href}>{actions.primary.label}</Link>
                <Link className={outlineButton} href={actions.secondary.href}>{actions.secondary.label}</Link>
              </div>
            </div>
            <figure aria-label="Example of a scored session" className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
              <figcaption className="text-xs text-muted">Example session</figcaption>
              <div className="mt-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-6xl font-semibold tracking-tight tabular-nums">7<span className="ml-1 text-2xl font-medium text-muted">km</span></p>
                  <p className="text-xl font-semibold">Long run</p>
                  <p className="mt-2 text-sm font-semibold text-accent">Verified<span className="font-normal text-ink"> · 6.4 of 7 km</span></p>
                </div>
                <ProgressRing ratio={0.91} />
              </div>
              <div aria-hidden="true" className="mt-6 flex flex-wrap gap-1.5">
                {Array.from({ length: 12 }, (_, index) => <span className={`size-2.5 rounded-full ${index < 5 ? "bg-accent" : "bg-line"}`} key={index} />)}
              </div>
              <p className="mt-2 text-xs text-muted">Week 5 of 12</p>
            </figure>
          </div>
        </section>

        <section>
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-2xl">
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
        <div className="mt-2"><LegalLinks /></div>
      </footer>
    </div>
  );
}
