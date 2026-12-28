import Link from "next/link";

import { formatDistance } from "@/src/features/activities/format";
import {
  EvaluationStateBadge,
  StatusSummary,
} from "@/src/features/evaluation/components/status-summary";
import type { AthleteEvaluationDashboard } from "@/src/features/evaluation/queries";
import { ActiveRaceGoalCard } from "@/src/features/race-goals/components/active-race-goal-card";
import { formatTrainingDate } from "@/src/features/training/format";
import { prescriptionComplianceState } from "@/src/features/evaluation/analytics";
import { AthleteMobileDashboard } from "@/src/features/evaluation/components/athlete-mobile-dashboard";
import { AthleteTrainingInsights } from "@/src/features/training-insights/components/athlete-training-insights";
import type { ProgramTrainingInsights } from "@/src/features/training-insights/types";

function countdownLabel(days: number | null) {
  if (days === null) return null;
  if (days > 0) return `${days} days until race`;
  if (days === 0) return "Race day";
  return `Race was ${Math.abs(days)} days ago`;
}

function WeeklySessionStatus({
  data,
  hasInsights,
}: {
  data: AthleteEvaluationDashboard;
  hasInsights: boolean;
}) {
  if (!data.compliance || !data.weeklyDistance) return null;
  return (
    <section className="space-y-5 rounded-2xl bg-surface p-5 border border-line sm:p-6">
      <div>
        <h2 className="text-xl font-semibold text-ink">This week&apos;s session status</h2>
        <p className="mt-1 text-sm text-muted">
          Session counts show how each workout is progressing. They are not a performance score.
        </p>
      </div>
      <StatusSummary counts={data.compliance} />
      {!hasInsights ? <div className="grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
        <div className="rounded-2xl bg-sunken p-4">
          <p className="text-xs font-semibold text-muted">Prescribed running distance</p>
          <p className="mt-2 text-2xl font-semibold text-ink">
            {data.weeklyDistance.prescribedDistanceM === null ? "Not specified" : formatDistance(data.weeklyDistance.prescribedDistanceM)}
          </p>
        </div>
        <div className="rounded-2xl bg-sunken p-4">
          <p className="text-xs font-semibold text-muted">Claimed running distance</p>
          <p className="mt-2 text-2xl font-semibold text-ink">{formatDistance(data.weeklyDistance.claimedRunningDistanceM)}</p>
          <p className="mt-1 text-xs text-muted">Submitted Claim evidence only</p>
        </div>
      </div> : null}
    </section>
  );
}

export function AthleteEvaluationDashboard({
  data,
  insights,
  readOnly = false,
  surveyAvailable = false,
}: {
  data: AthleteEvaluationDashboard;
  insights: ProgramTrainingInsights | null;
  readOnly?: boolean;
  surveyAvailable?: boolean;
}) {
  const countdown = countdownLabel(data.daysUntilRace);
  return (
    <>
      <AthleteMobileDashboard data={data} insights={insights} readOnly={readOnly} surveyAvailable={surveyAvailable} />
      <div className="hidden space-y-8 md:block">
      <section>
        <h1 className="text-2xl font-semibold text-ink tracking-tight">
          Welcome, {data.profile?.full_name ?? "athlete"}
        </h1>
        <p className="mt-3 max-w-2xl text-muted">
          Follow your current training week, submitted evidence, and authoritative Validation results.
        </p>
      </section>
      {surveyAvailable ? <Link className="block rounded-xl border border-line-strong bg-accent-soft px-5 py-4 text-sm font-semibold text-accent hover:bg-accent-soft" href="/survey">Research survey is available. Share your ProgrACE experience →</Link> : null}

      <div className="space-y-3">
        <ActiveRaceGoalCard goal={data.activeGoal} readOnly={readOnly} />
        {countdown ? (
          <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
            {countdown}
          </p>
        ) : null}
      </div>

      <WeeklySessionStatus data={data} hasInsights={insights !== null} />

      <section className="rounded-2xl bg-surface p-5 border border-line sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-accent">Current training</p>
            <h2 className="mt-1 text-xl font-semibold text-ink">
              {data.currentProgram?.name ?? "No current published program"}
            </h2>
          </div>
          {data.currentProgram ? (
            <Link className="text-sm font-semibold text-accent" href={`/dashboard/training/${data.currentProgram.id}`}>
              Open program →
            </Link>
          ) : null}
        </div>
        {data.currentWeek ? (
          <>
            <p className="mt-3 text-sm text-muted">
              Week {data.currentWeek.week_number}
              {data.currentWeek.phase ? ` · ${data.currentWeek.phase}` : ""} · {formatTrainingDate(data.currentWeek.start_date)}–{formatTrainingDate(data.currentWeek.end_date)}
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {data.currentWeek.prescriptions.map((prescription) => {
                const state = prescriptionComplianceState(prescription, data.today);
                return (
                  <Link
                    className="min-w-0 rounded-2xl border border-line p-4 hover:border-line-strong"
                    href={readOnly && data.currentProgram ? `/dashboard/training/${data.currentProgram.id}` : `/dashboard/training/prescriptions/${prescription.id}/claim`}
                    key={prescription.id}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-accent">
                          {prescription.training_menu.replaceAll("_", " ")}
                        </p>
                        <h3 className="mt-1 break-words font-semibold text-ink">{prescription.title}</h3>
                        <p className="mt-1 text-sm text-muted">{formatTrainingDate(prescription.scheduled_date)}</p>
                      </div>
                      <EvaluationStateBadge state={state} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        ) : (
          <p className="mt-4 text-sm text-muted">
            No prescription is scheduled in the current calendar week.
          </p>
        )}
      </section>

      <AthleteTrainingInsights insights={insights} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-surface p-5 border border-line sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-ink">Needs your attention</h2>
            <Link className="text-sm font-semibold text-accent" href="/dashboard/training">Open training</Link>
          </div>
          {data.attention.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No current-week items need attention.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.attention.map((item) => (
                <li className="rounded-2xl border border-line p-4" key={item.prescriptionId}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words font-semibold text-ink">{item.title}</p>
                      <p className="mt-1 text-sm text-muted">{formatTrainingDate(item.scheduledDate)}</p>
                    </div>
                    <EvaluationStateBadge state={item.state} />
                  </div>
                  <Link className="mt-3 inline-flex text-sm font-semibold text-accent" href={item.claimId ? `/dashboard/claims/${item.claimId}` : readOnly && data.currentProgram ? `/dashboard/training/${data.currentProgram.id}` : `/dashboard/training/prescriptions/${item.prescriptionId}/claim`}>
                    Review →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-surface p-5 border border-line sm:p-6">
          <h2 className="text-xl font-semibold text-ink">Recent Validation</h2>
          <p className="mt-1 text-sm text-muted">Most recently submitted training results.</p>
          {data.recentValidations.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No submitted results yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.recentValidations.map((item) => (
                <li className="rounded-2xl border border-line p-4" key={item.claimId}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words font-semibold text-ink">{item.title}</p>
                      <p className="mt-1 text-sm text-muted">{formatTrainingDate(item.scheduledDate)}</p>
                    </div>
                    <EvaluationStateBadge state={item.result} />
                  </div>
                  <p className="mt-3 text-sm text-muted">
                    {item.activityCount} {item.activityCount === 1 ? "activity" : "activities"} · {formatDistance(item.actualDistanceM)}
                    {item.rpeValues.length ? ` · RPE ${item.rpeValues.join(", ")}` : ""}
                  </p>
                  <Link className="mt-3 inline-flex text-sm font-semibold text-accent" href={`/dashboard/claims/${item.claimId}`}>
                    View result →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      </div>
    </>
  );
}
