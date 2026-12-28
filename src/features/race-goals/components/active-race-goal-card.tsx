import Link from "next/link";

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
      <section className="rounded-2xl bg-surface p-6 border border-line">
        <p className="text-sm font-semibold text-accent">
          Active race goal
        </p>
        <h2 className="mt-2 text-xl font-semibold text-ink">No target race yet</h2>
        <p className="mt-2 text-sm text-muted">
          Choose the event you are preparing for with an optional target finish time.
        </p>
        {!readOnly ? (
          <Link
            className="mt-5 inline-flex rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90"
            href="/dashboard/race-goals"
          >
            Set a race goal
          </Link>
        ) : null}
      </section>
    );
  }

  return (
    <section className="rounded-2xl bg-surface p-6 border border-line">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-accent">
            Target race
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-ink">{goal.race.name}</h2>
          {goal.race.location ? (
            <p className="mt-1 text-sm text-muted">{goal.race.location}</p>
          ) : null}
        </div>
        <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
          ACTIVE
        </span>
      </div>

      <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-xs font-semibold text-muted">Distance</dt>
          <dd className="mt-1 font-semibold text-ink">
            {formatDistanceName(goal.race.distance_m)}
          </dd>
          <dd className="text-sm text-muted">{formatDistanceKilometers(goal.race.distance_m)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-muted">Race date</dt>
          <dd className="mt-1 font-semibold text-ink">{formatRaceDate(goal.race.event_date)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-muted">Target finish</dt>
          <dd className="mt-1 font-semibold text-ink">
            {goal.target_finish_time_sec ? formatDuration(goal.target_finish_time_sec) : "Not set"}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-muted">Target pace</dt>
          <dd className="mt-1 font-semibold text-ink">
            {goal.target_finish_time_sec ? formatPace(goal.race.distance_m, goal.target_finish_time_sec) : "Not set"}
          </dd>
          <dd className="text-sm text-muted">Derived, not stored</dd>
        </div>
      </dl>

      <Link
        className="mt-6 inline-flex text-sm font-semibold text-accent hover:opacity-80"
        href="/dashboard/race-goals"
      >
        {readOnly ? "View race goal →" : "Manage race goal →"}
      </Link>
    </section>
  );
}
