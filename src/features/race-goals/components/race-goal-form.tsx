import {
  closeRaceGoal,
  setActiveRaceGoal,
  updateActiveRaceGoal,
} from "@/src/features/race-goals/actions";
import {
  formatDistanceKilometers,
  formatDistanceName,
  formatRaceDate,
} from "@/src/features/race-goals/format";
import type { Race, RaceGoalWithRace } from "@/src/features/race-goals/queries";
import { TargetFinishFields } from "@/src/features/race-goals/components/target-finish-fields";

const inputClassName =
  "mt-2 w-full rounded-xl border border-line-strong px-3 py-2 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft";

type RaceGoalFormProps = {
  activeGoal: RaceGoalWithRace | null;
  races: Race[];
  selectedRaceId?: string;
};

export function RaceGoalForm({ activeGoal, races, selectedRaceId }: RaceGoalFormProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl bg-surface p-6 border border-line">
        <h2 className="text-xl font-semibold text-ink">
          {activeGoal ? "Replace target race" : "Set target race"}
        </h2>
        <p className="mt-2 text-sm text-muted">
          Choose a race, with an optional target time, to guide your training toward race day.
        </p>

        <form action={setActiveRaceGoal} className="mt-6 space-y-5">
          <label className="block text-sm font-medium text-ink">
            Race
            <select
              className={inputClassName}
              defaultValue={selectedRaceId ?? ""}
              disabled={races.length === 0}
              name="raceId"
              required
            >
              <option disabled value="">
                Select a race
              </option>
              {races.map((race) => (
                <option key={race.id} value={race.id}>
                  {race.name} — {formatDistanceName(race.distance_m)} ({formatRaceDate(race.event_date)})
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs font-normal text-muted">Select the event this training plan will support.</span>
          </label>

          <TargetFinishFields />

          <label className="block text-sm font-medium text-ink">
            Notes (optional)
            <textarea className={inputClassName} maxLength={2000} name="notes" placeholder="Add optional context for your coach..." rows={4} />
          </label>

          <button
            className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90 disabled:cursor-not-allowed disabled:bg-line"
            disabled={races.length === 0}
            type="submit"
          >
            {activeGoal ? "Replace active goal" : "Set active goal"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl bg-surface p-6 border border-line">
        <h2 className="text-xl font-semibold text-ink">Update active goal</h2>
        {activeGoal ? (
          <>
            <p className="mt-2 text-sm text-muted">
              {activeGoal.race.name} · {formatDistanceKilometers(activeGoal.race.distance_m)}
            </p>
            <form action={updateActiveRaceGoal} className="mt-6 space-y-5">
              <input name="goalId" type="hidden" value={activeGoal.id} />
              <TargetFinishFields totalSeconds={activeGoal.target_finish_time_sec} />
              <label className="block text-sm font-medium text-ink">
                Notes (optional)
                <textarea
                  className={inputClassName}
                  defaultValue={activeGoal.notes ?? ""}
                  maxLength={2000}
                  name="notes"
                  placeholder="Add optional context for your coach..."
                  rows={4}
                />
              </label>
              <button
                className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90"
                type="submit"
              >
                Save planning details
              </button>
            </form>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-6">
              <form action={closeRaceGoal}>
                <input name="goalId" type="hidden" value={activeGoal.id} />
                <input name="status" type="hidden" value="CANCELLED" />
                <button
                  className="rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink hover:bg-sunken"
                  type="submit"
                >
                  Cancel goal
                </button>
              </form>
            </div>
            <p className="mt-4 text-sm text-muted">
              After race day, your Coach can close this goal. For a self-serve plan you can close it yourself. Your training history will remain available.
            </p>
          </>
        ) : (
          <p className="mt-3 text-sm text-muted">
            There is no active goal to update. Select a race to begin.
          </p>
        )}
      </section>
    </div>
  );
}
