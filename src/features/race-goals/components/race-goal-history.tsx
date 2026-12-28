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
    <section className="rounded-2xl bg-surface p-6 border border-line">
      <h2 className="text-xl font-semibold text-ink">Previous race goals</h2>
      <p className="mt-2 text-sm text-muted">
        Review the races you have completed or moved on from.
      </p>

      {goals.length === 0 ? (
        <p className="mt-6 rounded-xl bg-sunken px-4 py-5 text-sm text-muted">
          Your previous race goals will appear here.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full divide-y divide-line text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="pb-3 pr-6 font-semibold">Race</th>
                <th className="pb-3 pr-6 font-semibold">Date</th>
                <th className="pb-3 pr-6 font-semibold">Target</th>
                <th className="pb-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {goals.map((goal) => (
                <tr key={goal.id}>
                  <td className="py-4 pr-6">
                    <span className="font-semibold text-ink">{goal.race.name}</span>
                    <span className="block text-muted">
                      {formatDistanceName(goal.race.distance_m)}
                    </span>
                  </td>
                  <td className="py-4 pr-6 text-ink">{formatRaceDate(goal.race.event_date)}</td>
                  <td className="py-4 pr-6 font-medium text-ink">
                    {goal.target_finish_time_sec ? formatDuration(goal.target_finish_time_sec) : "Not set"}
                  </td>
                  <td className="py-4">
                    <span className="rounded-full bg-sunken px-2.5 py-1 text-xs font-semibold text-ink">
                      {goal.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
