import Link from "next/link";

import { formatRaceDate } from "@/src/features/race-goals/format";
import { TargetFinishFields } from "@/src/features/race-goals/components/target-finish-fields";
import { choosePresetRace, createPersonalRaceGoal, selectTrainingPreset } from "./actions";
import { PERSONAL_RACE_DISTANCES, presetStartDate, WEEKDAYS } from "./preset";
import type { TrainingPresetData } from "./queries";

const input = "mt-2 min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2 text-base text-ink";
const button = "pa-press min-h-12 rounded-xl bg-accent px-6 py-2 text-sm font-semibold text-on-accent";
const chip = "pa-press flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line px-3 text-sm has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:font-semibold";

export function TrainingPresetSection({ data, readOnly, currentProgramId }: {
  data: TrainingPresetData;
  readOnly: boolean;
  currentProgramId: string | null;
}) {
  const { goal, preset, durations } = data;
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
      <h2 className="font-serif text-2xl">Your plan, on your days.</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Pick a 5K, 10K, or 21K starter plan. Your schedule is ready immediately and every submitted
        session is scored automatically, with no Coach review.
      </p>
      {currentProgramId ? (
        <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-accent" href={`/dashboard/training/${currentProgramId}`}>
          View your current program →
        </Link>
      ) : readOnly ? null : !goal ? (
        <RaceStep data={data} />
      ) : !preset ? (
        <p className="mt-4 text-sm text-muted">
          Presets cover 5K, 10K, and 21K. To use one, change your <Link className="font-semibold text-accent" href="/dashboard/race-goals">race goal</Link>.
        </p>
      ) : durations.length === 0 ? (
        <p className="mt-4 text-sm text-muted">
          The {preset.name} plan needs at least {preset.min_weeks} weeks, counting race week. Choose a later <Link className="font-semibold text-accent" href="/dashboard/race-goals">race goal</Link>.
        </p>
      ) : (
        <form action={selectTrainingPreset} className="mt-5 grid gap-5 sm:grid-cols-2">
          <input name="raceGoalId" type="hidden" value={goal.id} />
          <input name="presetCode" type="hidden" value={preset.code} />
          <p className="text-sm font-semibold text-ink sm:col-span-2">
            {preset.name} plan · {goal.race.name} · {formatRaceDate(goal.race.event_date)}
          </p>
          <label className="text-sm font-medium sm:col-span-2">Plan length
            <select className={input} defaultValue={durations.at(-1)} name="durationWeeks" required>
              {durations.map((weeks) => (
                <option key={weeks} value={weeks}>
                  {weeks} weeks · starts {formatRaceDate(presetStartDate(goal.race.event_date, weeks)!)}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium">Days you can run (at least 3)</legend>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {WEEKDAYS.map((day) => (
                <label className={chip} key={day.value}>
                  <input defaultChecked={[2, 4, 7].includes(day.value)} name="runDays" type="checkbox" value={day.value} />
                  {day.label}
                </label>
              ))}
            </div>
            <p className="mt-1 text-xs text-muted">The plan uses up to 5 of them, depending on your weekly distance.</p>
          </fieldset>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium">Long run day</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {WEEKDAYS.slice(5).map((day) => (
                <label className={`${chip} px-4`} key={day.value}>
                  <input defaultChecked={day.value === 7} name="longRunDay" required type="radio" value={day.value} />
                  {day.label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="text-sm font-medium">Current weekly running distance (km)
            <input className={input} inputMode="decimal" max="200" min={preset.min_weekly_m / 1000} name="weeklyDistanceKm" required step="0.1" type="number" />
            <span className="mt-1 block text-xs font-normal text-muted">At least {preset.min_weekly_m / 1000} km.</span>
          </label>
          <label className="text-sm font-medium">Longest run in the last month (km)
            <input className={input} inputMode="decimal" max="42" min={preset.min_long_run_m / 1000} name="recentLongRunKm" required step="0.1" type="number" />
            <span className="mt-1 block text-xs font-normal text-muted">At least {preset.min_long_run_m / 1000} km.</span>
          </label>
          <p className="text-xs text-muted sm:col-span-2">
            This is a general starter plan, not medical advice. Stop if you feel pain, and check with a
            doctor first if you have a health condition.
          </p>
          <button className={`${button} sm:col-span-2`} type="submit">Create my {preset.name} plan</button>
        </form>
      )}
    </section>
  );
}

function RaceStep({ data }: { data: TrainingPresetData }) {
  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <form action={choosePresetRace} className="space-y-4 rounded-2xl border border-line p-4">
        <h3 className="font-semibold">Choose a listed race</h3>
        {data.races.length === 0 ? (
          <p className="text-sm text-muted">No listed race fits a preset yet. Set your own target instead.</p>
        ) : (
          <>
            <label className="block text-sm font-medium">Race
              <select className={input} defaultValue="" name="raceId" required>
                <option disabled value="">Select a race</option>
                {data.races.map((race) => (
                  <option key={race.id} value={race.id}>{race.name} ({formatRaceDate(race.event_date)})</option>
                ))}
              </select>
            </label>
            <TargetFinishFields />
            <button className={button} type="submit">Use this race</button>
          </>
        )}
      </form>
      <form action={createPersonalRaceGoal} className="space-y-4 rounded-2xl border border-line p-4">
        <h3 className="font-semibold">Set your own target</h3>
        <label className="block text-sm font-medium">Distance
          <select className={input} name="distanceM" required>
            {PERSONAL_RACE_DISTANCES.map((item) => <option key={item.distanceM} value={item.distanceM}>{item.label}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">Target date
          <input className={input} min={data.today} name="eventDate" required type="date" />
          <span className="mt-1 block text-xs font-normal text-muted">Allow at least 8 weeks for 5K and 10K, or 12 weeks for 21K.</span>
        </label>
        <TargetFinishFields />
        <button className={button} type="submit">Save my target</button>
      </form>
    </div>
  );
}
