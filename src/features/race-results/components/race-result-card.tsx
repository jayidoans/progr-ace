import Link from "next/link";

import { outlineButton } from "@/src/features/ui/kit";

import type { RaceResultContext } from "@/src/features/race-results/domain";
import { targetDifferenceSec } from "@/src/features/race-results/domain";
import { formatDifferenceText, formatDurationInput, raceResultStatusLabel } from "@/src/features/race-results/presentation";
import { formatDistanceKilometers, formatRaceDate, formatDuration } from "@/src/features/race-goals/format";
import { RaceResultForm } from "@/src/features/race-results/components/race-result-form";

export function RaceResultCard({ goalId, result, canRecord, raceDate, raceGoalStatus, raceName, raceDistanceM, targetFinishTimeSec, showTrainingProgress, programId }: { goalId: string; result: RaceResultContext | null; canRecord: boolean; raceDate: string; raceGoalStatus: string; raceName: string; raceDistanceM: number; targetFinishTimeSec: number | null; showTrainingProgress?: boolean; programId?: string | null }) {
  const displayRaceDate = result?.raceDate ?? raceDate;
  const displayTarget = result?.targetFinishTimeSec ?? targetFinishTimeSec;
  const finish = result?.status === "FINISHED" ? formatDurationInput(result.finishTimeSec) : "";
  return <section className="mt-4 rounded-2xl border border-line bg-surface p-5">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{raceName}</p>
        <p className="text-xs text-muted">{formatRaceDate(displayRaceDate)} · {formatDistanceKilometers(result?.raceDistanceM ?? raceDistanceM)}</p>
        <h2 className={finish ? "mt-2 text-5xl font-semibold tracking-tight tabular-nums" : "mt-2 text-base font-semibold"}>{finish || (result ? raceResultStatusLabel(result.status) : "No race result yet")}</h2>
        <p className="mt-1 text-sm text-muted">{result ? (displayTarget ? `Target ${formatDuration(displayTarget)} · ${formatDifferenceText(targetDifferenceSec(result, result.targetFinishTimeSec))}` : "Recorded manually for race day.") : raceGoalStatus === "CANCELLED" ? "A cancelled race goal cannot receive a new result." : canRecord ? "Record what happened after the race." : "Available after race day."}</p>
      </div>
      {showTrainingProgress && programId ? <Link className={outlineButton} href={`/dashboard/training/${programId}/progress`}>Training progress</Link> : null}
    </div>
    {result?.notes ? <p className="mt-4 whitespace-pre-wrap border-t border-line pt-4 font-serif text-lg">{result.notes}</p> : null}
    {canRecord ? <RaceResultEditor goalId={goalId} result={result} /> : null}
  </section>;
}

function RaceResultEditor({ goalId, result }: { goalId: string; result: RaceResultContext | null }) {
  return <details className="mt-6 rounded-2xl border border-line p-4"><summary className="cursor-pointer font-semibold text-accent">{result ? "Edit Race Result" : "How did your race go?"}</summary><RaceResultForm goalId={goalId} existing={result} /></details>;
}
