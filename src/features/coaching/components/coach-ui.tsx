import type { ComplianceCounts } from "@/src/features/evaluation/analytics";
import { validationLabel } from "@/src/features/validation/format";

const segments = [
  ["VERIFIED", "bg-accent"],
  ["PARTIAL", "bg-warn"],
  ["NEEDS_REVIEW", "bg-ink"],
  ["REJECTED", "bg-danger"],
  ["MISSED", "bg-danger opacity-50"],
  ["UPCOMING", "bg-line-strong opacity-50"],
] as const;

/** One proportional bar with a text legend, so status never relies on color alone. */
export function ComplianceBar({ counts }: { counts: ComplianceCounts }) {
  const shown = segments.filter(([state]) => counts[state] > 0);
  if (shown.length === 0) return <p className="text-xs text-muted">No sessions yet.</p>;
  return (
    <div>
      <div aria-hidden="true" className="pa-grow-x flex h-2 gap-0.5 overflow-hidden rounded-full">
        {shown.map(([state, color]) => (
          <span className={color} key={state} style={{ flexGrow: counts[state] }} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {shown.map(([state, color]) => (
          <li className="inline-flex items-center gap-1.5" key={state}>
            <span aria-hidden="true" className={`size-2 rounded-full ${color}`} />
            <span className="font-semibold tabular-nums">{counts[state]}</span>
            <span className="text-muted">{validationLabel(state)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return (
    <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
      {initials || "?"}
    </span>
  );
}

export { outlineButton, primaryButton } from "@/src/features/ui/kit";
