import Link from "next/link";
import type { ReactNode } from "react";

import { CountUp } from "@/src/features/ui/count-up";

export const primaryButton = "pa-press inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent disabled:opacity-60";
export const outlineButton = "pa-press inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong px-4 text-sm font-semibold hover:bg-sunken";

/** Page title, with an optional back link and one action. */
export function PageHeader({ title, description, back, action }: {
  title: string;
  description?: ReactNode;
  back?: { href: string; label: string };
  action?: ReactNode;
}) {
  return (
    <header>
      {back ? <Link className="mb-2 inline-flex min-h-11 items-center text-sm font-semibold text-accent" href={back.href}>← {back.label}</Link> : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-semibold tracking-tight">{title}</h1>
          {description ? <div className="mt-1 text-sm text-muted">{description}</div> : null}
        </div>
        {action}
      </div>
    </header>
  );
}

/** A 3×3 dot grid lit in a wave. The one signature motif, also used for plan progress. */
export function DotLoader({ label = "Loading" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted">
      <span aria-hidden="true" className="grid grid-cols-3 gap-0.5">
        {Array.from({ length: 9 }, (_, index) => (
          <span className="pa-dot size-1.5 rounded-full bg-accent" key={index} style={{ animationDelay: `${((index % 3) + Math.floor(index / 3)) * 90}ms` }} />
        ))}
      </span>
      {label}
    </span>
  );
}

export function ProgressRing({ ratio, size = "h-24 w-24" }: { ratio: number; size?: string }) {
  const circumference = 2 * Math.PI * 42;
  return (
    <svg aria-label={`${Math.round(ratio * 100)}%`} className={`${size} shrink-0`} role="img" viewBox="0 0 100 100">
      <circle className="stroke-line" cx="50" cy="50" fill="none" r="42" strokeWidth="9" />
      {ratio > 0 ? (
        <circle
          className="pa-ring stroke-accent" cx="50" cy="50" fill="none" r="42" strokeLinecap="round" strokeWidth="9"
          strokeDasharray={`${Math.min(ratio, 1) * circumference} ${circumference}`} transform="rotate(-90 50 50)"
        />
      ) : null}
      <text className="fill-ink text-[22px] font-semibold tabular-nums" dominantBaseline="central" textAnchor="middle" x="50" y="50">
        {Math.round(ratio * 100)}%
      </text>
    </svg>
  );
}

/** One number, one label, optionally one small visual. */
export function InsightCard({ label, value, unit, detail, children }: {
  label: string;
  value: ReactNode;
  unit?: string;
  detail?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-line bg-surface p-5">
      <div>
        <p className="text-sm font-semibold">{label}</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">
          {typeof value === "string" || typeof value === "number" ? <CountUp value={value} /> : value}{unit ? <span className="ml-1 text-lg font-medium text-muted">{unit}</span> : null}
        </p>
        {detail ? <p className="mt-1 text-sm text-muted">{detail}</p> : null}
      </div>
      {children}
    </div>
  );
}
