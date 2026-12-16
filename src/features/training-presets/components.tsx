import Link from "next/link";

import { selectHalfMarathonPreset } from "./actions";
import { halfMarathonStartDate } from "./half-marathon";
import type { getHalfMarathonPresetData } from "./queries";

type PresetData = Awaited<ReturnType<typeof getHalfMarathonPresetData>>;

const input = "mt-2 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-950";

export function HalfMarathonPresetSection({ data, readOnly, hasCurrentProgram }: {
  data: PresetData;
  readOnly: boolean;
  hasCurrentProgram: boolean;
}) {
  const goal = data.goal;
  return (
    <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
      <h2 className="text-xl font-bold">Choose a 21K training preset</h2>
      <p className="mt-2 text-sm text-gray-600">Choose a 12, 14, or 16-week starter plan. You need a current 20 km/week base and a recent run of at least 8 km; five running days need 25 km/week. Your schedule becomes available immediately.</p>
      {!goal ? <p className="mt-4 text-sm text-gray-600">Set an active 21K race goal to choose this preset.</p>
        : data.selectedProgramId ? <Link className="mt-4 inline-flex text-sm font-semibold text-indigo-700" href={`/dashboard/training/${data.selectedProgramId}`}>View your 21K program →</Link>
        : hasCurrentProgram ? <p className="mt-4 text-sm text-gray-600">You already have a training program for this race goal.</p>
        : data.availableWeeks.length === 0 ? <p className="mt-4 text-sm text-gray-600">This preset needs an active 21K goal with at least 12 weeks remaining before race week.</p>
        : readOnly ? null : (
          <form action={selectHalfMarathonPreset} className="mt-5 grid gap-4 sm:grid-cols-2">
            <input name="raceGoalId" type="hidden" value={goal.id} />
            <p className="text-sm text-gray-600 sm:col-span-2">Race: {goal.race.name} · {goal.race.event_date}. Plan starts on a Monday before race week.</p>
            <label className="text-sm font-medium">Plan length
              <select className={input} name="durationWeeks" required>
                {data.availableWeeks.map((weeks) => <option key={weeks} value={weeks}>{weeks} weeks · starts {halfMarathonStartDate(goal.race.event_date, weeks)}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">Running days per week
              <select className={input} defaultValue="3" name="runningDays" required>
                {[3, 4, 5].map((days) => <option key={days} value={days}>{days} days</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">Preferred long run day
              <select className={input} defaultValue="7" name="longRunDay" required>
                {[1, 2, 3, 4, 5, 6, 7].map((day) => <option key={day} value={day}>{dayName(day)}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">Current weekly running distance (km)
              <input className={input} max="200" min="20" name="weeklyDistanceKm" required step="0.1" type="number" />
            </label>
            <label className="text-sm font-medium">Recent longest run (km)
              <input className={input} max="42" min="8" name="recentLongRunKm" required step="0.1" type="number" />
            </label>
            <button className="rounded-md bg-indigo-600 px-4 py-2 font-semibold text-white sm:col-span-2" type="submit">Use this 21K plan</button>
          </form>
        )}
    </section>
  );
}

function dayName(day: number) {
  return ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][day] ?? "Unknown";
}
