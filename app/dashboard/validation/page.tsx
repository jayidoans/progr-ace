import Link from "next/link";

import { Avatar, primaryButton } from "@/src/features/coaching/components/coach-ui";
import { EvaluationStateBadge } from "@/src/features/evaluation/components/status-summary";
import { formatTrainingDate } from "@/src/features/training/format";
import { getValidationReviewQueue } from "@/src/features/validation/queries";
import { CountUp } from "@/src/features/ui/count-up";

export default async function ValidationQueuePage() {
  const reviews = await getValidationReviewQueue();
  const unresolved = reviews.filter(
    (review) => review.automatic_result === "NEEDS_REVIEW" && review.evaluation_source === "AUTOMATIC",
  );
  const resolved = reviews.filter(
    (review) => review.automatic_result !== "NEEDS_REVIEW" || review.evaluation_source === "COACH",
  );

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Review queue</h1>
          <p className="mt-2 text-6xl font-semibold tracking-tight tabular-nums"><CountUp value={unresolved.length} /></p>
          <p className="text-sm text-muted">{unresolved.length === 1 ? "session waiting" : "sessions waiting"}</p>
        </div>
        {unresolved[0] ? <Link className={primaryButton} href={`/dashboard/validation/${unresolved[0].claim_id}`}>Review next session</Link> : null}
      </header>

      <ReviewList empty="You're all caught up." reviews={unresolved} title="Needs review" />
      <ReviewList empty="No resolved training sessions yet." reviews={resolved} title="Resolved" />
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
    <section>
      <h2 className="text-base font-semibold">{title}</h2>
      {reviews.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
          {reviews.map((review) => {
            const athlete = review.claim.athlete.full_name ?? review.claim.athlete.email ?? "Athlete";
            return (
              <li key={review.id}>
                <Link className="flex items-center gap-3 p-4" href={`/dashboard/validation/${review.claim_id}`}>
                  <Avatar name={athlete} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{athlete}</span>
                    <span className="block truncate text-sm">{review.claim.prescription.title}</span>
                    <span className="block truncate text-xs text-muted">
                      {review.claim.prescription.training_week.program.name} · {formatTrainingDate(review.claim.prescription.scheduled_date)}
                    </span>
                  </span>
                  <EvaluationStateBadge state={review.result} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
