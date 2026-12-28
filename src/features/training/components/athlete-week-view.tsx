import Link from "next/link";

import { validationLabel } from "@/src/features/validation/format";
import type { AthleteWeek } from "../athlete-week";
import { addDays } from "../athlete-week-model";

const dateLabel = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

const kilometres = (metres: number) => (metres / 1000).toLocaleString("en-GB", { maximumFractionDigits: 1 });

const stateTone: Record<string, string> = {
  VERIFIED: "text-accent",
  PARTIAL: "text-warn",
  DRAFT: "text-warn",
  REJECTED: "text-danger",
  MISSED: "text-danger",
};

const stateMark: Record<string, string> = {
  VERIFIED: "✓",
  PARTIAL: "◐",
  DRAFT: "…",
  SUBMITTED: "…",
  NEEDS_REVIEW: "…",
  REJECTED: "✕",
  MISSED: "✕",
};

function relativeDay(date: string, today: string) {
  if (date === today) return "Today";
  if (date === addDays(today, -1)) return "Yesterday";
  if (date === addDays(today, 1)) return "Tomorrow";
  return dateLabel(date, { weekday: "long", day: "numeric", month: "long" });
}

function ResultRing({ ratio, size = "h-24 w-24" }: { ratio: number; size?: string }) {
  const circumference = 2 * Math.PI * 42;
  return (
    <svg aria-hidden="true" className={`${size} shrink-0`} viewBox="0 0 100 100">
      <circle className="stroke-line" cx="50" cy="50" fill="none" r="42" strokeWidth="9" />
      <circle
        className="stroke-accent" cx="50" cy="50" fill="none" r="42" strokeLinecap="round" strokeWidth="9"
        strokeDasharray={`${Math.min(ratio, 1) * circumference} ${circumference}`} transform="rotate(-90 50 50)"
      />
      <text className="fill-ink text-[22px] font-semibold tabular-nums" dominantBaseline="central" textAnchor="middle" x="50" y="50">
        {Math.round(ratio * 100)}%
      </text>
    </svg>
  );
}

export function AthleteWeekView({ week, programId, automatic, readOnly }: {
  week: AthleteWeek;
  programId: string;
  automatic: boolean;
  readOnly: boolean;
}) {
  const { focus, latest, today } = week;
  const href = (sessionId: string) => readOnly
    ? `/dashboard/training/${programId}`
    : `/dashboard/training/prescriptions/${sessionId}/claim`;
  const canLog = focus !== null && !readOnly && focus.date <= today
    && ["NOT_CLAIMED", "MISSED", "DRAFT"].includes(focus.state);
  const hasResult = focus !== null && ["VERIFIED", "PARTIAL", "REJECTED", "NEEDS_REVIEW"].includes(focus.state);

  return (
    <div className="space-y-4">
      <section aria-labelledby="focus-heading" className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
        {focus === null ? (
          <>
            <h2 className="text-xl font-semibold" id="focus-heading">No sessions left in this plan</h2>
            <p className="mt-2 text-sm text-muted">Open the plan to see how it went.</p>
          </>
        ) : (
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted">{relativeDay(focus.date, today)}</p>
              {focus.distanceM !== null ? (
                <p className="mt-2 text-6xl font-semibold tabular-nums tracking-tight">
                  {kilometres(focus.distanceM)}
                  <span className="ml-1 text-2xl font-medium text-muted">km</span>
                </p>
              ) : null}
              <h2 className="mt-1 text-xl font-semibold" id="focus-heading">{focus.title}</h2>
              {hasResult ? (
                <p className={`mt-2 text-sm font-semibold ${stateTone[focus.state] ?? "text-muted"}`}>
                  {validationLabel(focus.state)}
                  {focus.scored ? (
                    <span className="font-normal tabular-nums text-ink">
                      {" "}· {kilometres(focus.scored.actualM)} of {kilometres(focus.scored.targetM)} km
                    </span>
                  ) : null}
                </p>
              ) : null}
            </div>
            {hasResult && focus.scored ? <ResultRing ratio={focus.scored.actualM / focus.scored.targetM} /> : null}
          </div>
        )}
        {focus && (canLog || (hasResult && !readOnly)) ? (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {canLog ? (
              <Link className="pa-press inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-6 text-sm font-semibold text-on-accent sm:w-auto" href={href(focus.id)}>
                {focus.state === "DRAFT" ? "Finish your draft" : "Log this session"}
              </Link>
            ) : (
              <Link className="pa-press inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-line px-6 text-sm font-semibold sm:w-auto" href={href(focus.id)}>
                See details
              </Link>
            )}
            {canLog && automatic ? <p className="text-sm text-muted">Scored automatically when you submit.</p> : null}
          </div>
        ) : null}
      </section>

      {latest?.scored ? (
        <Link className="pa-press flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 sm:px-6" href={href(latest.id)}>
          <ResultRing ratio={latest.scored.actualM / latest.scored.targetM} size="h-14 w-14" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{relativeDay(latest.date, today)} · {latest.title}</span>
            <span className="block text-sm tabular-nums text-muted">
              <span className={`font-semibold ${stateTone[latest.state] ?? ""}`}>{validationLabel(latest.state)}</span>
              {" "}· {kilometres(latest.scored.actualM)} of {kilometres(latest.scored.targetM)} km
            </span>
          </span>
        </Link>
      ) : null}

      <section aria-labelledby="week-heading" className="rounded-2xl border border-line bg-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold" id="week-heading">
            Week {week.weekNumber} of {week.totalWeeks}
            {week.phase ? <span className="font-normal text-muted"> · {week.phase}</span> : null}
          </h2>
          <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent" href={`/dashboard/training/${programId}`}>
            Full plan
          </Link>
        </div>
        <div aria-hidden="true" className="flex flex-wrap gap-1.5">
          {Array.from({ length: week.totalWeeks }, (_, index) => (
            <span className={`h-2 w-2 rounded-full ${index < week.weekNumber ? "bg-accent" : "bg-line"}`} key={index} />
          ))}
        </div>
        <ol className="mt-4 grid grid-cols-7 gap-1 sm:gap-2">
          {week.days.map(({ date, sessions }) => {
            const session = sessions[0];
            const content = (
              <>
                <span className="text-xs text-muted">{dateLabel(date, { weekday: "narrow" })}</span>
                <span className="text-sm font-semibold tabular-nums">{dateLabel(date, { day: "numeric" })}</span>
                <span className="text-xs tabular-nums">
                  {session ? (session.distanceM !== null ? kilometres(session.distanceM) : "Run") : <span className="text-muted">–</span>}
                </span>
                <span aria-hidden="true" className={`h-4 text-xs font-bold ${stateTone[session?.state ?? ""] ?? "text-muted"}`}>
                  {session ? stateMark[session.state] ?? "" : ""}
                </span>
              </>
            );
            const shape = `flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl ${
              date === today ? "bg-accent-soft ring-2 ring-accent" : session ? "border border-line" : "bg-sunken"}`;
            const label = `${dateLabel(date, { weekday: "long", day: "numeric", month: "long" })}: ${
              session ? `${session.title}, ${validationLabel(session.state)}` : "Rest day"}`;
            return (
              <li key={date}>
                {session ? (
                  <Link aria-label={label} className={`pa-press ${shape}`} href={href(session.id)}>{content}</Link>
                ) : (
                  <div aria-label={label} className={shape} role="group">{content}</div>
                )}
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-xs text-muted">Distances in km.</p>
      </section>
    </div>
  );
}
