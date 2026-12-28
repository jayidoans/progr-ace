import {
  formatDistanceName,
  formatDuration,
  formatRaceDate,
} from "@/src/features/race-goals/format";
import type { RaceGoalWithRace } from "@/src/features/race-goals/queries";

type RaceGoalHistoryProps = {
  goals: RaceGoalWithRace[];
};

export function RaceGoalHistory({ goals }: RaceGoalHistoryProps) {
  return (
    <section aria-labelledby="goal-history">
      <h2 className="text-base font-semibold" id="goal-history">Previous race goals</h2>
      {goals.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Your previous race goals will appear here.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {goals.map((goal) => (
            <li className="flex items-center justify-between gap-3 py-3" key={goal.id}>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{goal.race.name}</span>
                <span className="block text-xs text-muted tabular-nums">
                  {formatDistanceName(goal.race.distance_m)} · {formatRaceDate(goal.race.event_date)}{goal.target_finish_time_sec ? ` · target ${formatDuration(goal.target_finish_time_sec)}` : ""}
                </span>
              </span>
              <span className="rounded-full bg-sunken px-2.5 py-1 text-xs font-semibold">{goal.status === "COMPLETED" ? "Completed" : goal.status === "CANCELLED" ? "Cancelled" : goal.status}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
