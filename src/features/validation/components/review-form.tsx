import { reviewTrainingClaim } from "@/src/features/validation/actions";
import type { ValidationWithChecks } from "@/src/features/validation/types";

export function ReviewForm({
  claimId,
  validation,
}: {
  claimId: string;
  validation: ValidationWithChecks;
}) {
  if (validation.automatic_result !== "NEEDS_REVIEW") {
    return (
      <p className="rounded-xl bg-sunken px-4 py-3 text-sm text-ink">
        This claim was resolved automatically and does not require a Coach decision.
      </p>
    );
  }

  return (
    <form action={reviewTrainingClaim} className="rounded-2xl bg-surface p-6 border border-line">
      <input name="claimId" type="hidden" value={claimId} />
      <h2 className="text-xl font-semibold">Coach decision</h2>
      <p className="mt-2 text-sm text-muted">
        Review the target, evidence, and automatic checks. Partial and Rejected decisions require a reason.
      </p>
      <label className="mt-5 block text-sm font-semibold text-ink">
        Reviewer note
        <textarea
          className="mt-2 min-h-28 w-full rounded-xl border border-line-strong px-3 py-2 font-normal"
          defaultValue={validation.reviewer_note ?? ""}
          maxLength={4000}
          name="reviewerNote"
        />
      </label>
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent" name="result" type="submit" value="VERIFIED">
          Verify
        </button>
        <button className="rounded-xl bg-warn px-4 py-2 text-sm font-semibold text-surface" name="result" type="submit" value="PARTIAL">
          Mark partial
        </button>
        <button className="rounded-xl bg-danger px-4 py-2 text-sm font-semibold text-on-danger" name="result" type="submit" value="REJECTED">
          Reject
        </button>
      </div>
    </form>
  );
}
