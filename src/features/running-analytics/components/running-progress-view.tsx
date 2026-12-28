"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { ComplianceCounts } from "@/src/features/evaluation/analytics";
import type { ProgramRunningAnalytics, RunningSessionTrend, WeeklyRunningAnalytics } from "@/src/features/running-analytics/domain";
import { filterLabel, filterRunningSessions, formatDistanceM, formatDurationSeconds, formatPaceSecondsPerKm, RUNNING_MENU_FILTERS, summarizeRunningAnalytics, type RunningMenuFilter } from "@/src/features/running-analytics/presentation";
import { formatTrainingDate, formatTrainingWeekRange } from "@/src/features/training/format";

const outcomeLabels: (keyof ComplianceCounts)[] = ["VERIFIED", "PARTIAL", "NEEDS_REVIEW", "REJECTED", "MISSED", "NOT_CLAIMED", "UPCOMING"];
const outcomeTone: Record<keyof ComplianceCounts, string> = {
  VERIFIED: "bg-accent", PARTIAL: "bg-warn", NEEDS_REVIEW: "bg-muted", REJECTED: "bg-danger", MISSED: "bg-ink", NOT_CLAIMED: "bg-line", UPCOMING: "bg-accent-soft", DRAFT: "bg-line", SUBMITTED: "bg-line-strong",
};

function OutcomeRow({ week }: { week: WeeklyRunningAnalytics }) {
  const total = Object.values(week.outcomes).reduce((sum, value) => sum + value, 0);
  return <div className="rounded-xl border border-line p-3">
    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm"><span className="font-semibold">Week {week.weekNumber}</span><span className="text-muted">{total} sessions</span></div>
    <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-sunken" aria-label={`Week ${week.weekNumber} session outcomes`}>
      {outcomeLabels.map((state) => week.outcomes[state] > 0 ? <span className={outcomeTone[state]} key={state} style={{ width: `${(week.outcomes[state] / Math.max(total, 1)) * 100}%` }} title={`${state}: ${week.outcomes[state]}`} /> : null)}
    </div>
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
      {outcomeLabels.map((state) => week.outcomes[state] > 0 ? <span key={state}><span className={`mr-1 inline-block h-2 w-2 rounded-full ${outcomeTone[state]}`} />{state.replaceAll("_", " ")} {week.outcomes[state]}</span> : null)}
    </div>
  </div>;
}

function TrendCard({ session }: { session: RunningSessionTrend }) {
  const multipleActivities = session.runningActivities.length > 1;
  return <article className="rounded-2xl border border-line p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-xs font-semibold text-muted">Week {session.weekNumber} · {formatTrainingDate(session.scheduledDate)}</p><h3 className="mt-1 font-semibold text-ink">{session.title}</h3><p className="mt-1 text-sm text-muted">{session.trainingMenu}{session.phase ? ` · ${session.phase}` : ""}</p></div>
      <span className="rounded-full bg-sunken px-2.5 py-1 text-xs font-semibold text-ink">{session.outcome.replaceAll("_", " ")}</span>
    </div>
    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
      <div><dt className="text-muted">Distance</dt><dd className="font-semibold">{formatDistanceM(session.actualRunningDistanceM)}</dd></div>
      <div><dt className="text-muted">Duration</dt><dd className="font-semibold">{formatDurationSeconds(session.actualRunningDurationSec)}</dd></div>
      <div><dt className="text-muted">{session.trainingMenu === "SPEED" ? "Whole-session pace" : "Pace"}</dt><dd className="font-semibold">{formatPaceSecondsPerKm(session.wholeSessionPaceSecPerKm)}</dd></div>
      <div><dt className="text-muted">HR / RPE</dt><dd className="font-semibold">{session.singleActivityAverageHrBpm === null ? "—" : `${session.singleActivityAverageHrBpm} bpm`} <span className="font-normal text-muted">·</span> {session.singleActivityRpe === null ? "—" : `RPE ${session.singleActivityRpe}`}</dd></div>
    </dl>
    {multipleActivities ? <details className="mt-4 rounded-xl bg-sunken p-3 text-sm"><summary className="cursor-pointer font-semibold">{session.runningActivities.length} activities · view activity details</summary><ul className="mt-3 space-y-2">{session.runningActivities.map((activity) => <li className="flex flex-wrap justify-between gap-2 border-t border-line pt-2" key={activity.id}><span>{activity.name}</span><span className="text-muted">{formatDistanceM(activity.distance_m)} · {activity.average_hr_bpm === null ? "—" : `${activity.average_hr_bpm} bpm`} · {activity.rpe === null ? "—" : `RPE ${activity.rpe}`}</span></li>)}</ul></details> : null}
  </article>;
}

export function RunningProgressView({ data }: { data: ProgramRunningAnalytics }) {
  const [filter, setFilter] = useState<RunningMenuFilter>("ALL");
  const summary = summarizeRunningAnalytics(data);
  const sessions = useMemo(() => filterRunningSessions(data.sessions, filter), [data.sessions, filter]);
  const hasPublished = data.weeks.length > 0;
  return <div className="space-y-8">
    <header className="rounded-2xl bg-surface p-5 border border-line sm:p-7"><h1 className="break-words text-2xl font-semibold text-ink tracking-tight">{data.context.programName}</h1><p className="mt-2 text-muted">{data.context.athleteName} · {data.context.raceName}</p><p className="mt-1 text-sm text-muted">Race day · {formatTrainingDate(data.context.raceDate)} · {data.context.currentWeekNumber ? `Week ${data.context.currentWeekNumber}` : "Program history"}</p>{data.context.programCancelledAt ? <p className="mt-4 rounded-xl bg-sunken px-4 py-3 text-sm text-ink">This program ended on {formatTrainingDate(data.context.programCancelledAt.slice(0, 10))}. Training progress remains available as history.</p> : null}</header>
    {!hasPublished ? <section className="rounded-2xl bg-surface p-6 text-sm text-muted border border-line">No published training sessions yet.</section> : <>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Planned running distance" value={formatDistanceM(summary.plannedDistanceM)} /><Metric label="Completed running distance" value={formatDistanceM(summary.completedDistanceM)} /><Metric label="Published sessions" value={String(summary.publishedSessions)} /><Metric label="Missed sessions" value={String(summary.missedSessions)} /></section>
      <section className="rounded-2xl bg-surface p-5 border border-line sm:p-6"><SectionHeading title="Weekly Running Distance" description="Explicit planned distance and submitted running evidence by published week." /><div className="mt-5 space-y-3">{data.weeks.map((week) => <div className={`rounded-xl border p-3 ${week.isCurrentWeek ? "border-line-strong bg-accent-soft" : "border-line"}`} key={week.weekId}><div className="flex flex-wrap justify-between gap-2 text-sm"><div><span className="font-semibold">Week {week.weekNumber}</span>{week.isCurrentWeek ? <span className="ml-2 rounded-full bg-accent-soft px-2 py-1 text-xs font-semibold text-accent">Current week</span> : null}{week.phase ? <span className="ml-2 text-muted">{week.phase}</span> : null}<p className="mt-1 text-xs text-muted">{formatTrainingWeekRange(week.startDate, week.endDate)}</p></div><div className="text-right"><p>Planned <strong>{formatDistanceM(week.prescribedRunningDistanceM)}</strong></p><p>Completed <strong>{formatDistanceM(week.actualClaimedRunningDistanceM)}</strong></p></div></div>{week.durationOnlyRunningPrescriptionCount > 0 ? <p className="mt-2 text-xs text-muted">{week.durationOnlyRunningPrescriptionCount} running session{week.durationOnlyRunningPrescriptionCount === 1 ? "" : "s"} has no distance target.</p> : null}</div>)}</div></section>
      <section className="rounded-2xl bg-surface p-5 border border-line sm:p-6"><SectionHeading title="Session Outcomes" description="Existing training outcome states by published week." /><div className="mt-5 grid gap-3 md:grid-cols-2">{data.weeks.map((week) => <OutcomeRow key={week.weekId} week={week} />)}</div></section>
      <section className="rounded-2xl bg-surface p-5 border border-line sm:p-6"><div className="flex flex-wrap items-end justify-between gap-4"><SectionHeading title="Running Trend" description="Observed running sessions linked through submitted Claims." /><div className="flex flex-wrap gap-2" aria-label="Running menu filter">{RUNNING_MENU_FILTERS.map((option) => <button className={`min-h-10 rounded-xl border px-3 text-sm font-semibold ${filter === option ? "border-accent bg-accent text-on-accent" : "border-line-strong text-ink hover:bg-sunken"}`} key={option} onClick={() => setFilter(option)} type="button" aria-pressed={filter === option}>{filterLabel(option)}</button>)}</div></div><div className="mt-5 space-y-3">{sessions.length === 0 ? <p className="rounded-2xl bg-sunken p-4 text-sm text-muted">No {filter === "ALL" ? "running" : filterLabel(filter)} training has been recorded for this program yet.</p> : sessions.map((session) => <TrendCard key={session.prescriptionId} session={session} />)}</div></section>
    </>}
  </div>;
}

function Metric({ label, value }: { label: string; value: string }) { return <div className="rounded-2xl bg-surface p-4 border border-line"><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-2 text-2xl font-semibold text-ink">{value}</p></div>; }
function SectionHeading({ title, description }: { title: string; description: string }) { return <div><h2 className="text-xl font-semibold text-ink">{title}</h2><p className="mt-1 text-sm text-muted">{description}</p></div>; }

export function TrainingProgressLink({ programId }: { programId: string }) { return <Link className="inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 text-sm font-semibold text-accent hover:bg-accent-soft" href={`/dashboard/training/${programId}/progress`}>Training Progress</Link>; }
