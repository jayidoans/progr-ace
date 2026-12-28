import { validationLabel } from "@/src/features/validation/format";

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
