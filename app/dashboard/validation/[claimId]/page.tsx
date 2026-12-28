import { isDemoDeployment } from "@/src/features/demo/server";
import { PageHeader } from "@/src/features/ui/kit";

import { ActivityEvidenceCard } from "@/src/features/claims/components/activity-evidence-card";
import { formatComponent, formatTrainingDate } from "@/src/features/training/format";
import { ReviewForm } from "@/src/features/validation/components/review-form";
import { ValidationSummary } from "@/src/features/validation/components/validation-summary";
import { getValidationReview } from "@/src/features/validation/queries";

const messages: Record<string, string> = {
  "review-saved": "Coach decision saved and is now visible to the athlete.",
};
const errors: Record<string, string> = {
  "invalid-review": "Choose a valid decision and provide a reason for Partial or Rejected.",
  "review-failed": "The review couldn't be saved. Please refresh the page and try again.",
};

export default async function ValidationReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ claimId: string }>;
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const [{ claimId }, feedback] = await Promise.all([params, searchParams]);
  const review = await getValidationReview(claimId);
  const demoMode = isDemoDeployment();
  const prescription = review.claim.prescription;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        back={{ href: "/dashboard/validation", label: "Review queue" }}
        description={<>{review.claim.athlete.full_name ?? review.claim.athlete.email ?? "Athlete"} · {prescription.training_week.program.name} · Week {prescription.training_week.week_number} · {formatTrainingDate(prescription.scheduled_date)}</>}
        title={prescription.title}
      />

      {feedback.message ? (
        <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent" role="status">
          {messages[feedback.message] ?? "Review updated."}
        </p>
      ) : null}
      {feedback.error ? (
        <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
          {errors[feedback.error] ?? "The review couldn't be completed."}
        </p>
      ) : null}

      <ValidationSummary validation={review} />

      <section aria-labelledby="evidence-heading">
        <h2 className="text-base font-semibold" id="evidence-heading">Submitted evidence</h2>
        <p className="text-sm text-muted">Planned: {prescription.components.map((component) => formatComponent(component)).join(" · ")}</p>
        <div className="mt-3 space-y-3">
          {review.claim.evidence.map((evidence) => (
            <ActivityEvidenceCard activity={evidence.activity} key={evidence.id} showNote />
          ))}
        </div>
        {review.claim.athlete_note ? <blockquote className="mt-4 whitespace-pre-wrap font-serif text-lg">“{review.claim.athlete_note}”</blockquote> : null}
      </section>

      {demoMode ? (
        <p className="rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
          Coach decisions are read-only in this synthetic demonstration.
        </p>
      ) : <ReviewForm claimId={review.claim_id} validation={review} />}
    </div>
  );
}
