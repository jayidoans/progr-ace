import Link from "next/link";
import { primaryButton } from "@/src/features/ui/kit";

import {
  formatDistanceKilometers,
  formatDistanceName,
  formatDuration,
  formatPace,
  formatRaceDate,
} from "@/src/features/race-goals/format";
import type { RaceGoalWithRace } from "@/src/features/race-goals/queries";

type ActiveRaceGoalCardProps = {
  goal: RaceGoalWithRace | null;
  readOnly?: boolean;
};

export function ActiveRaceGoalCard({ goal, readOnly = false }: ActiveRaceGoalCardProps) {
  if (!goal) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
        <h2 className="font-serif text-2xl">Every plan starts with a finish line.</h2>
        <p className="mt-2 text-sm text-muted">Choose the event you are preparing for. A target finish time is optional.</p>
        {!readOnly ? <Link className={`${primaryButton} mt-5`} href="/dashboard/race-goals">Set a race goal</Link> : null}
      </section>
    );
  }

  const time = goal.target_finish_time_sec;
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
      <p className="text-sm font-semibold">{goal.race.name}</p>
      <p className="mt-2 text-6xl font-semibold tracking-tight tabular-nums">{formatDistanceKilometers(goal.race.distance_m)}</p>
      <p className="text-sm text-muted">
        {formatDistanceName(goal.race.distance_m)} · {formatRaceDate(goal.race.event_date)}{goal.race.location ? ` · ${goal.race.location}` : ""}
      </p>
      <p className="mt-3 text-sm tabular-nums">
        {time ? <>Target <span className="font-semibold">{formatDuration(time)}</span> · <span className="font-semibold">{formatPace(goal.race.distance_m, time)}</span></> : "No target time set"}
      </p>
    </section>
  );
}
