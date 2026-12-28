import { isDemoDeployment } from "@/src/features/demo/server";

import {
  deleteClaimDraft,
  removeClaimActivity,
} from "@/src/features/claims/actions";
import { PageHeader } from "@/src/features/ui/kit";
import { formatDistance, formatDuration } from "@/src/features/activities/format";
import { ActivityEvidenceCard } from "@/src/features/claims/components/activity-evidence-card";
import { AvailableClaimActivities } from "@/src/features/claims/components/available-claim-activities";
import { ClaimDraftSubmission } from "@/src/features/claims/components/claim-draft-submission";
import { getAvailableActivitiesForClaim, getClaim } from "@/src/features/claims/queries";
import { formatComponent, formatTrainingDate } from "@/src/features/training/format";
import { ValidationSummary } from "@/src/features/validation/components/validation-summary";

const messages: Record<string, string> = {
  "draft-created": "Draft saved. Review the evidence before submission.",
  "note-updated": "Training note updated.",
  "evidence-added": "Activity evidence added.",
  "evidence-removed": "Activity evidence removed.",
  submitted: "Training session submitted. Its activities can no longer be changed.",
};

const errors: Record<string, string> = {
  "claim-update-failed": "The training note could not be updated.",
  "evidence-add-failed": "That activity couldn't be added. It may already be part of another training session.",
  "evidence-already-used": "That activity is already part of another training session.",
  "evidence-remove-failed": "The activity could not be removed from this draft.",
  "claim-submit-failed": "The training session couldn't be submitted. Add at least one activity and try again.",
  "preset-sport": "This session can only be submitted with running activities. Remove the other evidence and try again.",
  "preset-metric": "Every selected activity needs a distance before this session can be submitted.",
  "preset-date": "Every selected activity must be within one day of the scheduled date.",
};

export default async function TrainingClaimPage({
  params,
  searchParams,
}: {
  params: Promise<{ claimId: string }>;
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const [{ claimId }, feedback] = await Promise.all([params, searchParams]);
  const claim = await getClaim(claimId);
  const availableActivities = await getAvailableActivitiesForClaim(claim);
  const isDraft = claim.status === "DRAFT";
  const demoMode = isDemoDeployment();
  const totalDistance = claim.evidence.reduce(
    (sum, item) => sum + (item.activity.distance_m ?? 0),
    0,
  );
  const totalDuration = claim.evidence.reduce(
    (sum, item) => sum + (item.activity.duration_sec ?? 0),
    0,
  );
  const programId = claim.prescription.training_week.program.id;

  return (
    <div className="mx-auto w-full min-w-0 max-w-3xl space-y-6">
      <PageHeader
        action={<span className={`rounded-full px-3 py-1 text-sm font-semibold ${isDraft ? "bg-warn-soft text-warn" : "bg-accent-soft text-accent"}`}>{isDraft ? "Draft" : "Submitted"}</span>}
        back={{ href: `/dashboard/training/${programId}`, label: "Plan" }}
        description={<>{claim.prescription.training_week.program.name} · {formatTrainingDate(claim.prescription.scheduled_date)}{claim.submitted_at ? ` · Submitted ${new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(claim.submitted_at))}` : ""}</>}
        title={claim.prescription.title}
      />

      {feedback.message ? (
        <p className="break-words rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent" role="status">
          {messages[feedback.message] ?? "Claim updated."}
        </p>
      ) : null}
      {feedback.error ? (
        <p className="break-words rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
          {errors[feedback.error] ?? "The training session couldn't be updated."}
        </p>
      ) : null}

      {claim.validation ? <ValidationSummary validation={claim.validation} /> : null}

      <section className="min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Selected so far</p>
            <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums">{formatDistance(totalDistance || null)}</p>
            <p className="text-sm tabular-nums text-muted">{formatDuration(totalDuration || null)}</p>
          </div>
          <div className="text-sm">
            <p className="font-semibold">Target</p>
            {claim.prescription.components.map((component) => <p className="break-words text-muted" key={component.id}>{formatComponent(component)}</p>)}
          </div>
        </div>
      </section>

      {isDraft && claim.prescription.training_week.program.evaluation_mode === "AUTOMATIC" ? (
        <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">
          Scored automatically: at least 90% of the target is Verified, 50–89% is Partial, and less is
          Rejected. Use running activities dated within one day of the session. You can submit once.
        </p>
      ) : null}

      <section aria-labelledby="evidence-heading" className="min-w-0">
        <h2 className="text-base font-semibold" id="evidence-heading">Selected evidence</h2>
        {claim.evidence.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-line-strong p-4 text-sm text-muted">
            No activities selected yet. Add at least one activity before submitting.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {claim.evidence.map((item) => (
              <div key={item.id}>
                <ActivityEvidenceCard activity={item.activity} showNote />
                {isDraft && !demoMode ? (
                  <form action={removeClaimActivity} className="mt-2 text-right">
                    <input name="claimId" type="hidden" value={claim.id} />
                    <input name="activityId" type="hidden" value={item.activity_id} />
                    <button className="text-sm font-semibold text-danger" type="submit">
                      Remove evidence
                    </button>
                  </form>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {isDraft && !demoMode ? (
        <>
          <ClaimDraftSubmission
            athleteNote={claim.athlete_note}
            canSubmit={claim.evidence.length > 0}
            claimId={claim.id}
          />
          {availableActivities.length > 0 ? (
            <AvailableClaimActivities activities={availableActivities} claimId={claim.id} />
          ) : null}
          <section className="border-t border-line pt-6">
            <form action={deleteClaimDraft}>
              <input name="claimId" type="hidden" value={claim.id} />
              <button className="text-sm font-semibold text-danger" type="submit">
                Delete draft
              </button>
            </form>
          </section>
        </>
      ) : (
        <section className="min-w-0 max-w-full rounded-2xl bg-surface p-4 border border-line sm:p-6">
          <h2 className="text-xl font-semibold">Training note</h2>
          <p className="mt-3 whitespace-pre-wrap text-sm text-ink">
            {claim.athlete_note ?? "No training note added."}
          </p>
          <p className="mt-5 rounded-xl bg-sunken px-4 py-3 text-sm text-ink">
            This submitted training session and its activities are read-only.
          </p>
        </section>
      )}
    </div>
  );
}
