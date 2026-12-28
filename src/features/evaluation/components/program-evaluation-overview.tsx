import Link from "next/link";

import { formatDistance } from "@/src/features/activities/format";
import { StatusSummary } from "@/src/features/evaluation/components/status-summary";
import type { ProgramEvaluationOverview as ProgramEvaluationData } from "@/src/features/evaluation/queries";
import { formatTrainingDate } from "@/src/features/training/format";

export function ProgramEvaluationOverview({ evaluation }: { evaluation: ProgramEvaluationData }) {
  return (
    <section className="space-y-5 rounded-2xl bg-surface p-5 border border-line sm:p-6">
      <div>
        <p className="text-xs font-semibold text-accent">Program evaluation</p>
        <h2 className="mt-1 text-xl font-semibold text-ink">Session status overview</h2>
        <p className="mt-1 text-sm text-muted">Review training progress and completion for this program.</p>
      </div>
      <StatusSummary counts={evaluation.program.compliance} />
      <div className="grid gap-5 border-t border-line pt-5 lg:grid-cols-2">
        <div>
          <h3 className="font-semibold text-ink">Needs review</h3>
          {evaluation.needsReview.length === 0 ? <p className="mt-2 text-sm text-muted">No training sessions need review.</p> : (
            <ul className="mt-3 space-y-2">
              {evaluation.needsReview.map((item) => (
                <li className="rounded-xl bg-sunken p-3" key={item.claimId}>
                  <p className="text-sm font-semibold text-ink">{item.prescriptionTitle}</p>
                  <p className="mt-1 text-xs text-muted">{formatTrainingDate(item.scheduledDate)} · {item.activityCount} evidence · {formatDistance(item.actualDistanceM)}</p>
                  <Link className="mt-2 inline-flex text-sm font-semibold text-accent" href={`/dashboard/validation/${item.claimId}`}>Review →</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="font-semibold text-ink">Missed sessions</h3>
          {evaluation.missed.length === 0 ? <p className="mt-2 text-sm text-muted">No missed training sessions.</p> : (
            <ul className="mt-3 space-y-2">
              {evaluation.missed.map((item) => (
                <li className="rounded-xl bg-sunken p-3" key={`${item.prescriptionTitle}-${item.scheduledDate}`}>
                  <p className="text-sm font-semibold text-ink">{item.prescriptionTitle}</p>
                  <p className="mt-1 text-xs text-muted">{formatTrainingDate(item.scheduledDate)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
