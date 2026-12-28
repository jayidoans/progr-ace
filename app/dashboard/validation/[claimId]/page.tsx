import Link from "next/link";
import { isDemoDeployment } from "@/src/features/demo/server";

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
    <div className="mx-auto max-w-5xl space-y-7">
      <header>
        <Link className="text-sm font-semibold text-accent" href="/dashboard/validation">
          ← Review queue
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">{prescription.title}</h1>
        <p className="mt-2 text-muted">
          {review.claim.athlete.full_name ?? review.claim.athlete.email ?? "Athlete"} · {prescription.training_week.program.name}
        </p>
      </header>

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

      <section className="rounded-2xl bg-surface p-6 border border-line">
        <div className="grid gap-4 sm:grid-cols-3">
          <div><p className="text-sm text-muted">Race goal</p><p className="font-semibold">{prescription.training_week.program.race_goal.race.name}</p></div>
          <div><p className="text-sm text-muted">Training week</p><p className="font-semibold">Week {prescription.training_week.week_number} · {prescription.training_week.phase}</p></div>
          <div><p className="text-sm text-muted">Scheduled date</p><p className="font-semibold">{formatTrainingDate(prescription.scheduled_date)}</p></div>
        </div>
        <div className="mt-5 border-t border-line pt-5">
          <p className="text-xs font-semibold text-accent">{prescription.training_menu}</p>
          <div className="mt-2 space-y-1">
            {prescription.components.map((component) => (
              <p className="text-sm text-ink" key={component.id}>{formatComponent(component)}</p>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-surface p-6 border border-line">
        <h2 className="text-xl font-semibold">Submitted evidence</h2>
        <div className="mt-5 space-y-3">
          {review.claim.evidence.map((evidence) => (
            <ActivityEvidenceCard activity={evidence.activity} key={evidence.id} showNote />
          ))}
        </div>
        <div className="mt-5 border-t border-line pt-5">
          <p className="text-sm font-semibold">Training note</p>
          <p className="mt-2 whitespace-pre-wrap text-sm text-ink">
            {review.claim.athlete_note ?? "No Claim Note."}
          </p>
        </div>
      </section>

      <ValidationSummary validation={review} />
      {demoMode ? (
        <p className="rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
          Coach decisions are read-only in this synthetic demonstration.
        </p>
      ) : <ReviewForm claimId={review.claim_id} validation={review} />}
    </div>
  );
}
