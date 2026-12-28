import Link from "next/link";

import { formatTrainingDate } from "@/src/features/training/format";
import { validationLabel } from "@/src/features/validation/format";
import { getValidationReviewQueue } from "@/src/features/validation/queries";

export default async function ValidationQueuePage() {
  const reviews = await getValidationReviewQueue();
  const unresolved = reviews.filter(
    (review) => review.automatic_result === "NEEDS_REVIEW" && review.evaluation_source === "AUTOMATIC",
  );
  const resolved = reviews.filter(
    (review) => review.automatic_result !== "NEEDS_REVIEW" || review.evaluation_source === "COACH",
  );

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Coach review queue</h1>
        <p className="mt-3 max-w-2xl text-muted">
          Review submitted training sessions that need your attention and revisit previously resolved results.
        </p>
      </header>

      <ReviewList empty="You're all caught up. There are no training sessions waiting for review." reviews={unresolved} title="Needs review" />
      <ReviewList empty="No resolved training sessions yet." reviews={resolved} title="Resolved sessions" />
    </div>
  );
}

function ReviewList({
  empty,
  reviews,
  title,
}: {
  empty: string;
  reviews: Awaited<ReturnType<typeof getValidationReviewQueue>>;
  title: string;
}) {
  return (
    <section className="rounded-2xl bg-surface p-6 border border-line">
      <h2 className="text-xl font-semibold">{title}</h2>
      {reviews.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{empty}</p>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {reviews.map((review) => (
            <Link
              className="rounded-2xl border border-line p-4 hover:border-line-strong"
              href={`/dashboard/validation/${review.claim_id}`}
              key={review.id}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-accent">
                    {review.claim.prescription.training_menu}
                  </p>
                  <h3 className="mt-1 font-semibold">{review.claim.prescription.title}</h3>
                </div>
                <span className="rounded-full bg-sunken px-2.5 py-1 text-xs font-semibold text-ink">
                  {validationLabel(review.result)}
                </span>
              </div>
              <p className="mt-3 text-sm text-muted">
                {review.claim.athlete.full_name ?? review.claim.athlete.email ?? "Athlete"}
              </p>
              <p className="mt-1 text-xs text-muted">
                {review.claim.prescription.training_week.program.name} · {formatTrainingDate(review.claim.prescription.scheduled_date)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
