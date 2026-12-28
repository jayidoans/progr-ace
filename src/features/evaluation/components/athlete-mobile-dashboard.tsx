import Link from "next/link";

import { formatDistance } from "@/src/features/activities/format";
import { EvaluationStateBadge } from "@/src/features/evaluation/components/status-summary";
import type { AthleteEvaluationDashboard } from "@/src/features/evaluation/queries";
import { formatTrainingDate } from "@/src/features/training/format";
import { prescriptionComplianceState } from "@/src/features/evaluation/analytics";
import { AthleteTrainingInsights } from "@/src/features/training-insights/components/athlete-training-insights";
import type { ProgramTrainingInsights } from "@/src/features/training-insights/types";

function firstName(name: string | null | undefined) {
  return name?.trim().split(/\s+/)[0] || "Athlete";
}

function countdownLabel(days: number | null) {
  if (days === null) return null;
  if (days > 0) return `${days} days to race day`;
  if (days === 0) return "Race day is here";
  return `Race was ${Math.abs(days)} days ago`;
}

export function AthleteMobileDashboard({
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
  const prescriptions = data.currentWeek?.prescriptions ?? [];

  return (
    <div className="space-y-6 pb-24 md:hidden">
      <header className="pt-2">
        <h1 className="mt-1 text-2xl font-semibold text-ink tracking-tight">Hi, {firstName(data.profile?.full_name)}</h1>
        <p className="mt-2 text-sm text-muted">Your training, progress, and next action in one place.</p>
      </header>
      {surveyAvailable ? <Link className="rounded-2xl bg-accent-soft p-5 text-sm font-semibold text-accent border border-line" href="/survey">Research survey is available. Share your ProgrACE experience →</Link> : null}

      {data.activeGoal ? (
        <section className="overflow-hidden rounded-2xl bg-surface p-5 border border-line">
          <p className="text-xs font-semibold text-accent">Current race goal</p>
          <h2 className="mt-2 text-xl font-semibold leading-tight text-ink">{data.activeGoal.race.name}</h2>
          <p className="mt-2 text-sm text-ink">{formatTrainingDate(data.activeGoal.race.event_date)}</p>
          <div className="mt-4 flex items-end justify-between gap-3">
            <p className="rounded-full bg-accent-soft px-3 py-1.5 text-sm font-semibold text-accent">{countdown ?? "Active goal"}</p>
            <Link className="text-sm font-semibold text-accent" href="/dashboard/race-goals">View goal →</Link>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl bg-accent-soft p-5 border border-line">
          <p className="text-xs font-semibold text-accent">Get started</p>
          <h2 className="mt-2 text-xl font-semibold text-ink">Set your next race goal</h2>
          <Link className="mt-4 inline-flex rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent" href="/dashboard/race-goals">Add race goal</Link>
        </section>
      )}

      <section className="rounded-2xl bg-surface p-5 border border-line">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-accent">This week</p>
            <h2 className="mt-1 text-xl font-semibold text-ink">{data.currentProgram?.name ?? "Your training"}</h2>
            {data.currentWeek ? <p className="mt-1 text-sm text-muted">Week {data.currentWeek.week_number}{data.currentWeek.phase ? ` · ${data.currentWeek.phase}` : ""}</p> : null}
          </div>
          {data.currentProgram ? <Link className="rounded-full bg-accent-soft px-3 py-2 text-xs font-semibold text-accent" href={`/dashboard/training/${data.currentProgram.id}`}>Schedule</Link> : null}
        </div>

        {data.weeklyDistance && !insights ? <div className="mt-4 grid grid-cols-2 gap-3 border-y border-line py-4">
          <div><p className="text-[11px] font-semibold text-muted">Target</p><p className="mt-1 text-lg font-semibold text-ink">{data.weeklyDistance.prescribedDistanceM === null ? "—" : formatDistance(data.weeklyDistance.prescribedDistanceM)}</p></div>
          <div><p className="text-[11px] font-semibold text-muted">Claimed</p><p className="mt-1 text-lg font-semibold text-accent">{formatDistance(data.weeklyDistance.claimedRunningDistanceM)}</p></div>
        </div> : null}

        {prescriptions.length > 0 ? <ul className="mt-4 space-y-3">
          {prescriptions.map((prescription) => {
            const state = prescriptionComplianceState(prescription, data.today);
            return <li key={prescription.id}>
              <Link className="flex items-center justify-between gap-3 rounded-xl bg-sunken p-3.5 border border-line" href={readOnly && data.currentProgram ? `/dashboard/training/${data.currentProgram.id}` : `/dashboard/training/prescriptions/${prescription.id}/claim`}>
                <span className="min-w-0"><span className="block text-[11px] font-semibold text-accent">{prescription.training_menu}</span><span className="mt-0.5 block truncate font-semibold text-ink">{prescription.title}</span><span className="mt-0.5 block text-xs text-muted">{formatTrainingDate(prescription.scheduled_date)}</span></span>
                <EvaluationStateBadge state={state} />
              </Link>
            </li>;
          })}
        </ul> : <p className="mt-4 rounded-2xl bg-sunken p-4 text-sm text-muted">No sessions are scheduled for this calendar week.</p>}
      </section>

      {data.attention.length > 0 ? <section className="rounded-2xl bg-warn-soft p-5 border border-line">
        <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold text-warn">Action needed</p><h2 className="mt-1 text-lg font-semibold text-ink">Complete your training claim</h2></div><span className="rounded-full bg-surface px-3 py-1 text-sm font-semibold text-warn">{data.attention.length}</span></div>
        <Link className="mt-4 inline-flex text-sm font-semibold text-accent" href={data.attention[0].claimId ? `/dashboard/claims/${data.attention[0].claimId}` : readOnly && data.currentProgram ? `/dashboard/training/${data.currentProgram.id}` : `/dashboard/training/prescriptions/${data.attention[0].prescriptionId}/claim`}>Review next action →</Link>
      </section> : null}

      <AthleteTrainingInsights insights={insights} mobile />
    </div>
  );
}
