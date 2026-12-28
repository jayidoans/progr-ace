import type { TrainingScheduleWeek } from "@/src/features/training/queries";

type AthleteWeekReviewProps = {
  review: NonNullable<TrainingScheduleWeek["review"]>;
  weekId: string;
};

export function AthleteWeekReview({ review, weekId }: AthleteWeekReviewProps) {
  return (
    <section className="mt-6 border-t border-line pt-6" aria-labelledby={`athlete-week-review-${weekId}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-ink" id={`athlete-week-review-${weekId}`}>Coach feedback</h3>
          <p className="mt-2 whitespace-pre-wrap break-words font-serif text-lg text-ink">
            {review.coach_comment ?? "No written comment was added for this week."}
          </p>
        </div>
        <p className="shrink-0 text-right">
          <span className="block text-4xl font-semibold tabular-nums">{review.fulfillment_rating}<span className="text-base text-muted">/10</span></span>
          <span className="text-xs text-muted">Weekly rating</span>
        </p>
      </div>
    </section>
  );
}
