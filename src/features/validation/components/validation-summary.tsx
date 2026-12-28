import {
  distanceCompletion,
  formatValidationValue,
  validationLabel,
} from "@/src/features/validation/format";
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
  return (
    <section className="rounded-2xl bg-surface p-6 border border-line">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-accent">Validation</p>
          <h2 className="mt-1 text-xl font-semibold">Training result</h2>
          <p className="mt-2 text-sm text-muted">
            Based on the planned workout and the activities submitted for review.
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${resultStyles[validation.result]}`}>
          {validationLabel(validation.result)}
        </span>
      </div>

      <dl className="mt-5 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted">Reviewed by</dt>
          <dd className="font-semibold">{validationLabel(validation.evaluation_source)}</dd>
        </div>
        <div>
          <dt className="text-muted">Automatic result</dt>
          <dd className="font-semibold">{validationLabel(validation.automatic_result)}</dd>
        </div>
        <div>
          <dt className="text-muted">Evaluated</dt>
          <dd className="font-semibold">
            {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(
              new Date(validation.evaluated_at),
            )}
          </dd>
        </div>
      </dl>

      <div className="mt-5 space-y-3">
        {validation.checks.map((check) => {
          const completion = distanceCompletion(check);
          return (
            <article className="rounded-2xl border border-line p-4" key={check.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{validationLabel(check.check_type)}</h3>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    resultStyles[check.result] ?? resultStyles.INFO
                  }`}
                >
                  {validationLabel(check.result)}
                </span>
              </div>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted">Target</dt>
                  <dd className="font-semibold">
                    {formatValidationValue(check.target_value, check.target_text, check.unit)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Actual</dt>
                  <dd className="font-semibold">
                    {formatValidationValue(check.actual_value, check.actual_text, check.unit)}
                  </dd>
                </div>
              </dl>
              {completion !== null ? (
                <p className="mt-3 text-sm font-semibold text-ink">
                  Distance completion: {completion}%
                </p>
              ) : null}
              <p className="mt-2 text-sm text-muted">{check.message}</p>
            </article>
          );
        })}
      </div>

      {validation.evaluation_source === "COACH" ? (
        <div className="mt-5 rounded-2xl bg-accent-soft p-4">
          <p className="text-sm font-semibold text-accent">Coach review</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-accent">
            {validation.reviewer_note ?? "Accepted by the Coach without an additional note."}
          </p>
        </div>
      ) : null}
    </section>
  );
}
