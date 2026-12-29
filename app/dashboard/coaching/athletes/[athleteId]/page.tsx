import Link from "next/link";
import { notFound } from "next/navigation";
import { isDemoDeployment } from "@/src/features/demo/server";

import { Avatar, ComplianceBar, outlineButton, primaryButton } from "@/src/features/coaching/components/coach-ui";
import { getCoachAthletesProgress } from "@/src/features/evaluation/queries";
import { FinishProgramForm } from "@/src/features/coaching/components/finish-program-form";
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
import { formatWibDateTime } from "@/src/lib/format-time";

const messages: Record<string, string> = {
  "goal-completed": "Program finished. It is now in History.",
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
    <div className="mx-auto max-w-4xl space-y-6">
      <Link className="text-sm font-semibold text-accent" href="/dashboard/coaching/athletes">← Athletes</Link>
      <header className="flex items-center gap-3">
        <Avatar name={athlete.athleteName} />
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-semibold tracking-tight">{athlete.athleteName}</h1>
          <p className="break-all text-sm text-muted">{athlete.athleteEmail ?? "Email unavailable"}</p>
        </div>
      </header>

      {query.message && messages[query.message] ? <p className="rounded-2xl bg-accent-soft p-4 text-sm text-accent" role="status">{messages[query.message]}</p> : null}
      {query.error && errors[query.error] ? <p className="rounded-2xl bg-danger-soft p-4 text-sm text-danger" role="alert">{errors[query.error]}</p> : null}

      {(() => {
        const cards = athlete.goals.map((goal) => {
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
                {goal.completedAt ? <p className="mt-1 text-xs text-muted">Completed {formatWibDateTime(goal.completedAt)}</p> : null}
              </div>
              {canComplete ? (
                <FinishProgramForm athleteId={athlete.athleteId} goalId={goal.goalId} />
              ) : goal.status === "ACTIVE" ? (
                <p className="max-w-xs text-sm text-muted">You can finish this program from race day.</p>
              ) : null}
            </div>

            {goal.needsReview.length + goal.missed.length > 0 ? (
              <section aria-label="Needs your attention" className="mt-5">
                <ul className="divide-y divide-line border-y border-line">
                  {goal.needsReview.map((item) => (
                    <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={item.claimId}>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">{item.prescriptionTitle}</span>
                        <span className="block text-xs text-muted">Needs review · {formatTrainingDate(item.scheduledDate)}</span>
                      </span>
                      <Link className={primaryButton} href={`/dashboard/validation/${item.claimId}`}>Review</Link>
                    </li>
                  ))}
                  {goal.missed.map((item) => (
                    <li className="flex items-center justify-between gap-3 py-3" key={`${item.programId}-${item.prescriptionTitle}-${item.scheduledDate}`}>
                      <span className="text-sm">{item.prescriptionTitle}</span>
                      <span className="shrink-0 text-xs font-semibold text-danger">Missed · {formatTrainingDate(item.scheduledDate)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="mt-6 border-t border-line pt-6">
              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold text-ink">{goal.currentProgram.name}</h3>
                  <p className="mt-1 text-sm text-muted">
                    {goal.currentProgram.currentWeekNumber
                      ? `Current published week ${goal.currentProgram.currentWeekNumber}`
                      : "No published session in the current week"}
                    {goal.programCount > 1 ? ` · ${goal.programCount} published programs for this goal` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                <Link className={outlineButton} href={`/dashboard/training/${goal.currentProgram.id}`}>Open Training Program</Link>
                <Link className={outlineButton} href={`/dashboard/training/${goal.currentProgram.id}/progress`}>Training Progress</Link>
                <Link className={outlineButton} href={`/reports/coaching/athletes/${athlete.athleteId}/programs/${goal.currentProgram.id}`}>Export to PDF</Link>
                </div>
              </div>
              <div className="mt-5"><ComplianceBar counts={goal.currentProgram.compliance} /></div>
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

          </article>
        );
        });
        const openCount = athlete.goals.filter((goal) => goal.status === "ACTIVE").length;
        return (
          <>
            {cards.slice(0, openCount)}
            {openCount < cards.length ? (
              <details open={openCount === 0 || undefined}>
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">History ({cards.length - openCount})</summary>
                <div className="mt-3 space-y-6">{cards.slice(openCount)}</div>
              </details>
            ) : null}
          </>
        );
      })()}
    </div>
  );
}
