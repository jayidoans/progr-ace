import Link from "next/link";
import { notFound } from "next/navigation";
import { isDemoDeployment } from "@/src/features/demo/server";

import { StatusSummary } from "@/src/features/evaluation/components/status-summary";
import { getCoachAthletesProgress } from "@/src/features/evaluation/queries";
import { completeCoachedRaceGoal } from "@/src/features/race-goals/actions";
import { canOfferRaceGoalCompletion } from "@/src/features/race-goals/completion";
import { formatDuration, formatRaceDate } from "@/src/features/race-goals/format";
import { formatTrainingDate } from "@/src/features/training/format";
import { getRaceResultsForGoals } from "@/src/features/race-results/queries";
import { RaceResultCard } from "@/src/features/race-results/components/race-result-card";
import { CoachProgramStatistics } from "@/src/features/running-analytics/components/coach-program-statistics";
import { getCoachProgramsRunningAnalytics } from "@/src/features/running-analytics/queries";
import { measureRouteWorkflow } from "@/src/features/performance/diagnostics";
import { CoachProgramTrainingInsights } from "@/src/features/training-insights/components/coach-training-insights";
import { getProgramTrainingInsights } from "@/src/features/training-insights/queries";

const messages: Record<string, string> = {
  "goal-completed": "The race goal is completed. Training history remains available.",
};

const errors: Record<string, string> = {
  "invalid-goal": "The race goal could not be identified.",
  "race-not-finished": "This race goal can be completed on or after race day.",
  "completion-failed": "The race goal could not be completed. Check your access and try again.",
};

export default async function CoachAthleteDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ athleteId: string }>;
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const [{ athleteId }, query] = await Promise.all([params, searchParams]);
  const demoMode = isDemoDeployment();
  const data = await measureRouteWorkflow(
    { route: "dashboard.coaching.athlete", workflow: "coach.athlete.progress", operation: "progress-route" },
    () => getCoachAthletesProgress(athleteId),
    (result) => ({ athletes: result.athletes.length, raceGoals: result.athletes.reduce((total, item) => total + item.goals.length, 0) }),
  );
  const athlete = data.athletes.find((item) => item.athleteId === athleteId);
  if (!athlete) notFound();
  const featuredProgramId = athlete.goals[0]?.currentProgram.id ?? null;
  const [raceResults, programAnalytics, insights] = await measureRouteWorkflow(
    { route: "dashboard.coaching.athlete", workflow: "coach.athlete.progress", operation: "detail-data" },
    () => Promise.all([
      getRaceResultsForGoals(athlete.goals.map((goal) => goal.goalId)),
      getCoachProgramsRunningAnalytics(
        athlete.goals.map((goal) => goal.currentProgram.id),
        data.today,
      ),
      featuredProgramId ? getProgramTrainingInsights(featuredProgramId, data.today) : Promise.resolve(null),
    ]),
    ([results, analytics, projection]) => ({ programs: analytics.length, raceGoals: results.length, weeks: projection?.fourWeekTrend.length ?? 0 }),
  );
  const resultByGoal = new Map(raceResults.map((result) => [result.athleteRaceGoalId, result]));
  const analyticsByProgram = new Map(programAnalytics.map((analytics) => [analytics.context.programId, analytics]));

  return (
    <div className="space-y-8">
      <Link className="text-sm font-semibold text-accent" href="/dashboard/coaching/athletes">← Athletes</Link>
      <header>
        <h1 className="break-words text-2xl font-semibold text-ink tracking-tight">{athlete.athleteName}</h1>
        <p className="mt-2 break-all text-sm text-muted">{athlete.athleteEmail ?? "Email unavailable"}</p>
      </header>

      {query.message && messages[query.message] ? <p className="rounded-2xl bg-accent-soft p-4 text-sm text-accent" role="status">{messages[query.message]}</p> : null}
      {query.error && errors[query.error] ? <p className="rounded-2xl bg-danger-soft p-4 text-sm text-danger" role="alert">{errors[query.error]}</p> : null}

      {athlete.goals.map((goal) => {
        const canComplete = !demoMode && canOfferRaceGoalCompletion(goal.status, goal.raceDate, data.today);
        return (
          <article className="rounded-2xl bg-surface p-5 border border-line sm:p-6" key={goal.goalId}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="break-words text-xl font-semibold text-ink">{goal.raceName}</h2>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${goal.status === "ACTIVE" ? "bg-accent-soft text-accent" : "bg-sunken text-ink"}`}>{goal.status}</span>
                </div>
                <p className="mt-2 text-sm text-muted">Race date: {formatRaceDate(goal.raceDate)}</p>
                <p className="mt-1 text-sm text-muted">Target finish: {goal.targetFinishTimeSec ? formatDuration(goal.targetFinishTimeSec) : "Not set"}</p>
                {goal.completedAt ? <p className="mt-1 text-xs text-muted">Completed {new Date(goal.completedAt).toLocaleString("en-GB")}</p> : null}
              </div>
              {canComplete ? (
                <details className="w-full rounded-2xl border border-line-strong p-4 text-sm sm:w-auto sm:max-w-sm">
                  <summary className="cursor-pointer font-semibold text-accent">Mark as Completed</summary>
                  <p className="mt-3 text-muted">
                    This closes the athlete&apos;s active race goal. Training history, activities, claims, and validation results will remain available.
                  </p>
                  <form action={completeCoachedRaceGoal} className="mt-4 flex flex-wrap gap-3">
                    <input name="athleteId" type="hidden" value={athlete.athleteId} />
                    <input name="goalId" type="hidden" value={goal.goalId} />
                    <button className="min-h-11 rounded-xl bg-accent px-4 py-2 font-semibold text-on-accent hover:opacity-90" type="submit">Mark as Completed</button>
                  </form>
                </details>
              ) : goal.status === "ACTIVE" ? (
                <p className="max-w-xs text-sm text-muted">Completion becomes available on race day.</p>
              ) : null}
            </div>

            <section className="mt-6 border-t border-line pt-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-ink">{goal.currentProgram.name}</h3>
                  <p className="mt-1 text-sm text-muted">
                    {goal.currentProgram.currentWeekNumber
                      ? `Current published week ${goal.currentProgram.currentWeekNumber}`
                      : "No published session in the current week"}
                    {goal.programCount > 1 ? ` · ${goal.programCount} published programs for this goal` : ""}
                  </p>
                </div>
                <Link className="inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 text-sm font-semibold text-accent hover:bg-accent-soft" href={`/dashboard/training/${goal.currentProgram.id}`}>Open Training Program</Link>
                <Link className="inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 text-sm font-semibold text-accent hover:bg-accent-soft" href={`/dashboard/training/${goal.currentProgram.id}/progress`}>Training Progress</Link>
                <Link className="inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 text-sm font-semibold text-accent hover:bg-accent-soft" href={`/reports/coaching/athletes/${athlete.athleteId}/programs/${goal.currentProgram.id}`}>Export to PDF</Link>
              </div>
              <div className="mt-5"><StatusSummary counts={goal.currentProgram.compliance} /></div>
              {insights && goal.currentProgram.id === insights.program.id ? <CoachProgramTrainingInsights insights={insights} /> : null}
              {analyticsByProgram.get(goal.currentProgram.id) ? (
                <CoachProgramStatistics data={analyticsByProgram.get(goal.currentProgram.id)!} />
              ) : null}
            </section>

            <RaceResultCard
              canRecord={!demoMode && goal.status !== "CANCELLED" && data.today >= goal.raceDate}
              goalId={goal.goalId}
              programId={goal.currentProgram.id}
              raceDate={goal.raceDate}
              raceDistanceM={goal.raceDistanceM}
              raceGoalStatus={goal.status}
              raceName={goal.raceName}
              result={resultByGoal.get(goal.goalId) ?? null}
              showTrainingProgress
              targetFinishTimeSec={goal.targetFinishTimeSec}
            />

            <div className="mt-6 grid gap-5 border-t border-line pt-6 lg:grid-cols-2">
              <section>
                <h3 className="font-semibold text-ink">Needs review</h3>
                {goal.needsReview.length === 0 ? <p className="mt-2 text-sm text-muted">No training sessions are waiting for review.</p> : <ul className="mt-3 space-y-2">{goal.needsReview.map((item) => <li className="rounded-xl bg-accent-soft p-3 text-sm" key={item.claimId}><p className="font-semibold">{item.prescriptionTitle}</p><p className="mt-1 text-muted">{formatTrainingDate(item.scheduledDate)}</p><Link className="mt-2 inline-flex font-semibold text-accent" href={`/dashboard/validation/${item.claimId}`}>Review Validation →</Link></li>)}</ul>}
              </section>
              <section>
                <h3 className="font-semibold text-ink">Missed training</h3>
                {goal.missed.length === 0 ? <p className="mt-2 text-sm text-muted">No missed training sessions in this program view.</p> : <ul className="mt-3 space-y-2">{goal.missed.map((item) => <li className="rounded-xl bg-sunken p-3 text-sm" key={`${item.programId}-${item.prescriptionTitle}-${item.scheduledDate}`}><p className="font-semibold">{item.prescriptionTitle}</p><p className="mt-1 text-muted">{formatTrainingDate(item.scheduledDate)}</p></li>)}</ul>}
              </section>
            </div>
          </article>
        );
      })}
    </div>
  );
}
