import {
  distanceCompletion,
  formatValidationValue,
  validationLabel,
} from "@/src/features/validation/format";
import { ProgressRing } from "@/src/features/ui/kit";
import type { ValidationWithChecks } from "@/src/features/validation/types";

const resultStyles: Record<string, string> = {
  VERIFIED: "bg-accent-soft text-accent",
  PARTIAL: "bg-warn-soft text-warn",
  NEEDS_REVIEW: "bg-sunken text-ink",
  REJECTED: "bg-danger-soft text-danger",
  PASS: "bg-accent-soft text-accent",
  FAIL: "bg-danger-soft text-danger",
  NOT_EVALUABLE: "bg-sunken text-ink",
  INFO: "bg-sunken text-ink",
};

export function ValidationSummary({ validation }: { validation: ValidationWithChecks }) {
  const completion = validation.checks.map((check) => distanceCompletion(check)).find((value) => value !== null) ?? null;
  return (
    <section aria-label="Training result" className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold">Training result</p>
          <p className={`mt-2 inline-block rounded-full px-4 py-1.5 text-2xl font-semibold ${resultStyles[validation.result]}`}>
            {validationLabel(validation.result)}
          </p>
          <p className="mt-2 text-sm text-muted">
            {validationLabel(validation.evaluation_source)} · {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(validation.evaluated_at))}
            {validation.evaluation_source === "COACH" ? ` · Automatic result: ${validationLabel(validation.automatic_result)}` : ""}
          </p>
        </div>
        {completion === null ? null : <ProgressRing ratio={completion / 100} />}
      </div>

      <ul className="mt-6 divide-y divide-line border-t border-line">
        {validation.checks.map((check) => (
          <li className="py-4" key={check.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{validationLabel(check.check_type)}</h3>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${resultStyles[check.result] ?? resultStyles.INFO}`}>
                {validationLabel(check.result)}
              </span>
            </div>
            <p className="mt-1 text-sm tabular-nums">
              <span className="text-lg font-semibold">{formatValidationValue(check.actual_value, check.actual_text, check.unit)}</span>
              <span className="text-muted"> · planned {formatValidationValue(check.target_value, check.target_text, check.unit)}</span>
              {distanceCompletion(check) === null ? null : <span className="text-muted"> · {distanceCompletion(check)}%</span>}
            </p>
            <p className="mt-1 text-sm text-muted">{check.message}</p>
          </li>
        ))}
      </ul>

      {validation.evaluation_source === "COACH" ? (
        <div className="rounded-2xl bg-accent-soft p-4">
          <p className="text-sm font-semibold text-accent">Coach review</p>
          <p className="mt-1 whitespace-pre-wrap font-serif text-lg">
            {validation.reviewer_note ?? "Accepted by the Coach without an additional note."}
          </p>
        </div>
      ) : null}
    </section>
  );
}
