import {
  formatActivityDate,
  formatDistance,
  formatDuration,
  formatSportType,
} from "@/src/features/activities/format";
import { saveActivityComment, saveWeekReview } from "@/src/features/training-review/actions";
import { formatTrainingDate } from "@/src/features/training/format";
import type { TrainingScheduleWeek } from "@/src/features/training/queries";

type CoachCurrentWeekReviewProps = {
  isCurrentWeek: boolean;
  programId: string;
  week: TrainingScheduleWeek;
};

export function CoachCurrentWeekReview({ isCurrentWeek, programId, week }: CoachCurrentWeekReviewProps) {
  const claimedSessions = week.prescriptions.filter(
    (prescription) => prescription.claim?.status === "SUBMITTED" && prescription.claim.evidence.length > 0,
  );

  return (
    <section className="mt-6 border-t border-line pt-6" aria-labelledby={`week-review-${week.id}`}>
      <div>
        <p className="text-xs font-semibold text-accent">Coach review</p>
        <h3 className="mt-1 text-lg font-semibold text-ink" id={`week-review-${week.id}`}>
          {isCurrentWeek ? "Current week feedback" : "Week feedback"}
        </h3>
        <p className="mt-1 text-sm text-muted">
          Open a claimed session to review its Activities, then record an overall weekly rating.
        </p>
      </div>

      <div className="mt-5 space-y-3">
        {claimedSessions.length === 0 ? (
          <p className="rounded-xl bg-sunken px-4 py-4 text-sm text-muted">
            No submitted Activity evidence is available for this week yet.
          </p>
        ) : claimedSessions.map((prescription) => (
          <details className="rounded-xl border border-line bg-sunken" key={prescription.id}>
            <summary className="cursor-pointer list-none px-4 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
              <span className="block text-xs font-semibold text-accent">
                {prescription.training_menu} · {formatTrainingDate(prescription.scheduled_date)}
              </span>
              <span className="mt-1 block font-semibold text-ink">{prescription.title}</span>
              <span className="mt-1 block text-sm text-muted">
                {prescription.claim!.evidence.length} claimed {prescription.claim!.evidence.length === 1 ? "Activity" : "Activities"}
              </span>
            </summary>
            <div className="space-y-4 border-t border-line bg-surface p-4">
              {prescription.claim!.evidence.map((evidence) => (
                <article className="rounded-2xl border border-line p-4" key={evidence.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-accent">
                        {formatSportType(evidence.activity.sport_type)}
                      </p>
                      <h4 className="mt-1 break-words font-semibold text-ink">{evidence.activity.name}</h4>
                      <p className="mt-1 text-sm text-muted">{formatActivityDate(evidence.activity.started_at)}</p>
                    </div>
                    <span className="rounded-full bg-sunken px-2.5 py-1 text-xs font-semibold text-muted">
                      {evidence.activity.source}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div><dt className="text-muted">Distance</dt><dd className="font-semibold">{formatDistance(evidence.activity.distance_m)}</dd></div>
                    <div><dt className="text-muted">Duration</dt><dd className="font-semibold">{formatDuration(evidence.activity.duration_sec)}</dd></div>
                    <div><dt className="text-muted">Average HR</dt><dd className="font-semibold">{evidence.activity.average_hr_bpm ? `${evidence.activity.average_hr_bpm} bpm` : "—"}</dd></div>
                    <div><dt className="text-muted">RPE</dt><dd className="font-semibold">{evidence.activity.rpe === null ? "—" : `${evidence.activity.rpe}/10`}</dd></div>
                  </dl>
                  {evidence.activity.notes ? (
                    <div className="mt-3 rounded-xl bg-sunken px-3 py-2 text-sm text-ink">
                      <span className="font-semibold">Athlete note:</span>{" "}
                      <span className="whitespace-pre-wrap">{evidence.activity.notes}</span>
                    </div>
                  ) : null}
                  <form action={saveActivityComment} className="mt-4 border-t border-line pt-4">
                    <input name="claimActivityId" type="hidden" value={evidence.id} />
                    <input name="programId" type="hidden" value={programId} />
                    <label className="text-sm font-semibold text-ink" htmlFor={`activity-comment-${evidence.id}`}>
                      Coach comment
                    </label>
                    <textarea
                      className="mt-2 min-h-24 w-full rounded-xl border border-line-strong px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent-soft"
                      defaultValue={evidence.comment?.coach_comment ?? ""}
                      id={`activity-comment-${evidence.id}`}
                      maxLength={4000}
                      name="coachComment"
                      placeholder="Add specific feedback for this Activity."
                      required
                    />
                    <button className="mt-3 min-h-11 rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-accent hover:bg-accent-soft" type="submit">
                      Save Activity Comment
                    </button>
                  </form>
                </article>
              ))}
            </div>
          </details>
        ))}
      </div>

      <form action={saveWeekReview} className="mt-6 rounded-2xl border border-line-strong bg-accent-soft p-4">
        <input name="programId" type="hidden" value={programId} />
        <input name="trainingWeekId" type="hidden" value={week.id} />
        <div className="grid gap-4 md:grid-cols-[12rem_1fr]">
          <div>
            <label className="text-sm font-semibold text-ink" htmlFor={`week-rating-${week.id}`}>Fulfillment rating</label>
            <select
              className="mt-2 min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-sm"
              defaultValue={week.review?.fulfillment_rating ?? ""}
              id={`week-rating-${week.id}`}
              name="fulfillmentRating"
              required
            >
              <option disabled value="">Select 0–10</option>
              {Array.from({ length: 11 }, (_, rating) => <option key={rating} value={rating}>{rating} / 10</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-semibold text-ink" htmlFor={`week-comment-${week.id}`}>Week comment</label>
            <textarea
              className="mt-2 min-h-24 w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent-soft"
              defaultValue={week.review?.coach_comment ?? ""}
              id={`week-comment-${week.id}`}
              maxLength={4000}
              name="coachComment"
              placeholder="Summarize this week's fulfillment and important context."
            />
          </div>
        </div>
        <button className="mt-4 min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90" type="submit">
          Save Week Review
        </button>
      </form>
    </section>
  );
}
