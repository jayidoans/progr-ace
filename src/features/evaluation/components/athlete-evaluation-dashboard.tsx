import Link from "next/link";

import { formatDistance } from "@/src/features/activities/format";
import { WeeklyStravaProgress } from "@/src/features/dashboard/weekly-strava-stats";
import { prescriptionComplianceState } from "@/src/features/evaluation/analytics";
import { EvaluationStateBadge } from "@/src/features/evaluation/components/status-summary";
import type { AthleteEvaluationDashboard } from "@/src/features/evaluation/queries";
import { formatTrainingDate } from "@/src/features/training/format";
import { canShowDistanceRatio, presentDistanceCoverage } from "@/src/features/training-insights/presentation";
import type { ProgramTrainingInsights, TrainingInsightWeek } from "@/src/features/training-insights/types";
import { InsightCard, primaryButton, ProgressRing } from "@/src/features/ui/kit";
import { CountUp } from "@/src/features/ui/count-up";

function firstName(name: string | null | undefined) {
  return name?.trim().split(/\s+/)[0] || "athlete";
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
  const sessions = data.currentWeek?.prescriptions ?? [];
  const sessionHref = (prescriptionId: string) =>
    readOnly && data.currentProgram
      ? `/dashboard/training/${data.currentProgram.id}`
      : `/dashboard/training/prescriptions/${prescriptionId}/claim`;
  const attention = data.attention[0];
  const days = data.daysUntilRace;
  const distance = data.weeklyDistance;
  const ratio = distance?.prescribedDistanceM ? distance.claimedRunningDistanceM / distance.prescribedDistanceM : null;
  const verified = data.compliance?.VERIFIED ?? 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-24 md:pb-0">
      <h1 className="text-2xl font-semibold tracking-tight">Hi, {firstName(data.profile?.full_name)}</h1>
      {surveyAvailable ? <Link className="block rounded-2xl bg-accent-soft px-5 py-4 text-sm font-semibold text-accent" href="/survey">Research survey is open. Share your ProgrACE experience →</Link> : null}

      {data.stravaWeeks ? <WeeklyStravaProgress progress={data.stravaWeeks} /> : null}

      <section aria-labelledby="race-heading" className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
        {data.activeGoal ? (
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{days === null ? "Your race" : days > 0 ? "Race day in" : days === 0 ? "Race day" : "Race was"}</p>
              {days === null || days === 0 ? null : (
                <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums">
                  <CountUp value={Math.abs(days)} /><span className="ml-2 text-2xl font-medium text-muted">{Math.abs(days) === 1 ? "day" : "days"}{days < 0 ? " ago" : ""}</span>
                </p>
              )}
              <h2 className="mt-1 break-words text-xl font-semibold" id="race-heading">{data.activeGoal.race.name}</h2>
              <p className="text-sm text-muted">{formatTrainingDate(data.activeGoal.race.event_date)}</p>
            </div>
            {attention ? (
              <Link className={`${primaryButton} w-full sm:w-auto`} href={attention.claimId ? `/dashboard/claims/${attention.claimId}` : sessionHref(attention.prescriptionId)}>
                {data.attention.length === 1 ? "Finish 1 session" : `Finish ${data.attention.length} sessions`}
              </Link>
            ) : (
              <Link className={`${primaryButton} w-full sm:w-auto`} href="/dashboard/training">Open training</Link>
            )}
          </div>
        ) : (
          <>
            <h2 className="font-serif text-2xl" id="race-heading">Every plan starts with a finish line.</h2>
            <p className="mt-2 text-sm text-muted">Pick a race or your own target date, then choose a plan.</p>
            <Link className={`${primaryButton} mt-5`} href="/dashboard/training">Set your race target</Link>
          </>
        )}
      </section>

      {data.currentProgram ? (<>
      <section aria-label="This week at a glance" className="grid gap-4 sm:grid-cols-3">
        <InsightCard
          label="Distance this week"
          unit="km"
          value={distance ? (distance.claimedRunningDistanceM / 1000).toLocaleString("en-GB", { maximumFractionDigits: 1 }) : "–"}
          detail={distance?.prescribedDistanceM ? `of ${formatDistance(distance.prescribedDistanceM)} planned` : "No distance target"}
        >
          {ratio === null ? null : <ProgressRing ratio={ratio} size="h-20 w-20" />}
        </InsightCard>
        <InsightCard label="Sessions verified" value={verified} detail={`of ${sessions.length} this week`}>
          <div aria-hidden="true" className="flex flex-wrap gap-1.5">
            {sessions.map((session) => (
              <span className={`size-3 rounded-full ${prescriptionComplianceState(session, data.today) === "VERIFIED" ? "bg-accent" : "bg-line"}`} key={session.id} />
            ))}
          </div>
        </InsightCard>
        <InsightCard label="Four-week trend" value={insights?.fourWeekTrend.length ? presentDistanceCoverage(insights.fourWeekTrend[insights.fourWeekTrend.length - 1].actualDistance).value : "–"} detail="Latest week, recorded">
          {insights?.fourWeekTrend.length ? <Trend weeks={insights.fourWeekTrend} programId={insights.program.id} /> : <p className="text-xs text-muted">Appears once your plan is under way.</p>}
        </InsightCard>
      </section>

      <section aria-labelledby="week-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold" id="week-heading">
            This week{data.currentWeek ? <span className="font-normal text-muted"> · Week {data.currentWeek.week_number}{data.currentWeek.phase ? ` · ${data.currentWeek.phase}` : ""}</span> : null}
          </h2>
          {data.currentProgram ? <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent" href={`/dashboard/training/${data.currentProgram.id}`}>Full plan →</Link> : null}
        </div>
        {sessions.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No sessions scheduled this calendar week.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface">
            {sessions.map((session) => (
              <li key={session.id}>
                <Link className="flex min-h-16 items-center justify-between gap-3 px-4 py-3" href={sessionHref(session.id)}>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{session.title}</span>
                    <span className="block text-xs text-muted">{formatTrainingDate(session.scheduled_date)}</span>
                  </span>
                  <EvaluationStateBadge state={prescriptionComplianceState(session, data.today)} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="results-heading">
        <h2 className="text-base font-semibold" id="results-heading">Recent results</h2>
        {data.recentValidations.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No submitted results yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {data.recentValidations.map((item) => (
              <li key={item.claimId}>
                <Link className="flex min-h-16 items-center justify-between gap-3 py-3" href={`/dashboard/claims/${item.claimId}`}>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{item.title}</span>
                    <span className="block text-xs text-muted tabular-nums">
                      {formatTrainingDate(item.scheduledDate)} · {formatDistance(item.actualDistanceM)}{item.rpeValues.length ? ` · RPE ${item.rpeValues.join(", ")}` : ""}
                    </span>
                  </span>
                  <EvaluationStateBadge state={item.result} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      </>) : (
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent" href="/dashboard/race-goals">Previous races and results →</Link>
      )}
    </div>
  );
}

function Trend({ weeks, programId }: { weeks: TrainingInsightWeek[]; programId: string }) {
  return (
    <Link aria-label="Open training progress" className="flex h-14 items-end gap-2" href={`/dashboard/training/${programId}/progress`}>
      {weeks.map((week) => {
        const ratio = canShowDistanceRatio(week.plannedDistance, week.actualDistance)
          ? Math.min(week.actualDistance.value! / week.plannedDistance.value!, 1)
          : 0;
        return (
          <span
            className="relative h-full flex-1 overflow-hidden rounded-md bg-sunken"
            key={week.id}
            title={`Week ${week.weekNumber}: ${presentDistanceCoverage(week.actualDistance).value} of ${presentDistanceCoverage(week.plannedDistance).value}`}
          >
            <span className="pa-grow-y absolute inset-x-0 bottom-0 bg-accent" style={{ height: `${ratio * 100}%` }} />
          </span>
        );
      })}
    </Link>
  );
}
