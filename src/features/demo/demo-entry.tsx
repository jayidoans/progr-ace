import { enterDemo } from "@/src/features/demo/login";

const errorMessages: Record<string, string> = {
  "rate-limited": "Too many demo entry attempts. Please wait a minute and try again.",
  unavailable: "The demonstration is temporarily unavailable. Please try again later.",
};

export function DemoEntry({ error }: { error?: string }) {
  return (
    <main className="min-h-screen bg-canvas px-4 py-12 text-ink sm:px-6 sm:py-20">
      <div className="mx-auto max-w-5xl">
        <div className="rounded-2xl border border-line bg-surface p-6 sm:p-10 lg:p-14">
          <p className="text-sm font-semibold text-accent">
            Progr-ACE DEMO PAGE
          </p>
          <h1 className="mt-5 max-w-4xl text-2xl font-semibold sm:text-5xl tracking-tight">
            ProgrACE: Evidence-Based Training Management for Athlete–Coach Collaboration
          </h1>
          <p className="mt-6 max-w-3xl text-base leading-7 text-muted sm:text-lg">
            ProgrACE is an online running training platform supporting structured coaching,
            evidence-based training claims, validation, and longitudinal training insights.
          </p>

          <aside className="mt-8 rounded-2xl border border-warn-line bg-warn-soft p-4 text-sm leading-6 text-warn">
            This demonstration contains synthetic data only. Changes are disabled and no real
            athlete information is displayed. The demonstration uses a fixed reference date of
            8 January 2027.
          </aside>

          {error && errorMessages[error] ? (
            <p className="mt-5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
              {errorMessages[error]}
            </p>
          ) : null}

          <section className="mt-9 grid gap-4 md:grid-cols-2" aria-labelledby="demo-perspective-title">
            <h2 className="sr-only" id="demo-perspective-title">Choose a demonstration perspective</h2>
            <article className="rounded-2xl border border-line p-6">
              <p className="text-xs font-semibold text-accent">Athlete perspective</p>
              <h3 className="mt-2 text-2xl font-semibold">Explore as Atlit Strava</h3>
              <p className="mt-3 text-sm leading-6 text-muted">
                Review the published marathon plan, training evidence, validation outcomes,
                progress analytics, and weekly insights.
              </p>
              <form action={enterDemo} className="mt-6">
                <input name="role" type="hidden" value="ATHLETE" />
                <button className="min-h-12 w-full rounded-xl bg-accent px-5 py-3 font-semibold text-on-accent hover:opacity-90" type="submit">
                  Explore as Athlete
                </button>
              </form>
            </article>

            <article className="rounded-2xl border border-line p-6">
              <p className="text-xs font-semibold text-accent">Coach perspective</p>
              <h3 className="mt-2 text-2xl font-semibold">Explore as Kuch</h3>
              <p className="mt-3 text-sm leading-6 text-muted">
                Review Athlete progress, submitted evidence, Coach evaluation, training insights,
                and the printable longitudinal report.
              </p>
              <form action={enterDemo} className="mt-6">
                <input name="role" type="hidden" value="COACH" />
                <button className="min-h-12 w-full rounded-xl bg-accent px-5 py-3 font-semibold text-on-accent hover:opacity-90" type="submit">
                  Explore as Coach
                </button>
              </form>
            </article>
          </section>

          <footer className="mt-10 border-t border-line pt-6 text-sm text-muted">
            Contact: Jay Idoan Sihotang · jay.sihotang@unai.edu
          </footer>
        </div>
      </div>
    </main>
  );
}
