import type { ComplianceCounts } from "@/src/features/evaluation/analytics";
import { validationLabel } from "@/src/features/validation/format";

const visibleStates = [
  "VERIFIED",
  "PARTIAL",
  "NEEDS_REVIEW",
  "REJECTED",
  "MISSED",
  "UPCOMING",
] as const;

const tone: Record<(typeof visibleStates)[number], string> = {
  VERIFIED: "bg-accent-soft text-accent",
  PARTIAL: "bg-warn-soft text-warn",
  NEEDS_REVIEW: "bg-sunken text-ink",
  REJECTED: "bg-danger-soft text-danger",
  MISSED: "bg-sunken text-ink",
  UPCOMING: "bg-accent-soft text-accent",
};

export function StatusSummary({ counts }: { counts: ComplianceCounts }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {visibleStates.map((state) => (
        <div className={`rounded-xl px-3 py-3 ${tone[state]}`} key={state}>
          <dt className="text-[11px] font-semibold">
            {validationLabel(state)}
          </dt>
          <dd className="mt-1 text-2xl font-semibold">{counts[state]}</dd>
        </div>
      ))}
    </dl>
  );
}

export function EvaluationStateBadge({ state }: { state: string }) {
  const classes =
    state === "VERIFIED"
      ? "bg-accent-soft text-accent"
      : state === "PARTIAL"
        ? "bg-warn-soft text-warn"
        : state === "REJECTED" || state === "MISSED"
          ? "bg-danger-soft text-danger"
          : state === "NEEDS_REVIEW"
            ? "bg-sunken text-ink"
            : "bg-sunken text-ink";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${classes}`}>
      {validationLabel(state)}
    </span>
  );
}
