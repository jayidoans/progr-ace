import { requestHalfMarathonPreset, reviewHalfMarathonPreset } from "./actions";
import { halfMarathonStartDate } from "./half-marathon";
import type { getHalfMarathonPresetData } from "./queries";

type PresetData = Awaited<ReturnType<typeof getHalfMarathonPresetData>>;

const input = "mt-2 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-950";

export function HalfMarathonPresetSection({ data, isAuthor, readOnly, hasCurrentProgram }: {
  data: PresetData;
  isAuthor: boolean;
  readOnly: boolean;
  hasCurrentProgram: boolean;
}) {
  if (isAuthor) {
    return (
      <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-xl font-bold">21K preset requests</h2>
        <p className="mt-2 text-sm text-gray-600">Approval creates a draft. Review its targets and publish it through the existing Coach workflow.</p>
        {data.requests.length === 0 ? <p className="mt-4 text-sm text-gray-600">No pending requests.</p> : (
          <div className="mt-5 space-y-4">
            {data.requests.map((request) => (
              <div className="rounded-lg border border-gray-200 p-4" key={request.id}>
                <p className="font-semibold">{request.race_goal?.athlete?.full_name ?? "Athlete"} · {request.race_goal?.race?.name ?? "21K race"}</p>
                <p className="mt-1 text-sm text-gray-600">Race: {request.race_goal?.race?.event_date} · {request.duration_weeks} weeks · {request.running_days} running days/week · long run: {dayName(request.long_run_day)}</p>
                <p className="mt-1 text-sm text-gray-600">Current week: {request.weekly_distance_m / 1000} km · recent long run: {request.recent_long_run_m / 1000} km</p>
                {!readOnly ? <form action={reviewHalfMarathonPreset} className="mt-4 flex flex-wrap gap-2">
                  <input name="requestId" type="hidden" value={request.id} />
                  <button className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white" name="decision" type="submit" value="approve">Create draft for review</button>
                  <button className="rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold" name="decision" type="submit" value="decline">Decline</button>
                </form> : null}
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  const goal = data.goal;
  const currentRequest = data.requests.find((request) => request.race_goal_id === goal?.id);
  return (
    <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
      <h2 className="text-xl font-bold">Request a 21K training preset</h2>
      <p className="mt-2 text-sm text-gray-600">A 12, 14, or 16-week starting plan. You need a current 20 km/week base and a recent run of at least 8 km; five running days need 25 km/week. A Coach reviews the generated draft before publication.</p>
      {!goal ? <p className="mt-4 text-sm text-gray-600">Set an active 21K race goal to request this preset.</p>
        : currentRequest?.status === "PENDING" ? <p className="mt-4 rounded-md bg-blue-50 p-3 text-sm text-blue-800">Your request is waiting for Coach review.</p>
        : currentRequest?.status === "APPROVED" ? <p className="mt-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">A Coach created your draft. It will appear when published.</p>
        : hasCurrentProgram ? <p className="mt-4 text-sm text-gray-600">You already have a training program for this race goal.</p>
        : data.availableWeeks.length === 0 ? <p className="mt-4 text-sm text-gray-600">This preset needs an active 21K goal with at least 12 weeks remaining before race week.</p>
        : readOnly ? null : (
          <form action={requestHalfMarathonPreset} className="mt-5 grid gap-4 sm:grid-cols-2">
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
            <button className="rounded-md bg-indigo-600 px-4 py-2 font-semibold text-white sm:col-span-2" type="submit">Request 21K preset</button>
          </form>
        )}
    </section>
  );
}

function dayName(day: number) {
  return ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][day] ?? "Unknown";
}
