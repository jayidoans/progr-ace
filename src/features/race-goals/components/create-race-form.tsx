import { createRace } from "@/src/features/race-goals/actions";
import { FieldHelp } from "@/src/features/ui/field-help";

const inputClassName =
  "mt-2 w-full rounded-xl border border-line-strong px-3 py-2 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft";

export function CreateRaceForm() {
  return (
    <section className="rounded-2xl bg-surface p-6 border border-line">
      <h2 className="text-xl font-semibold text-ink">Create a race</h2>
      <p className="mt-2 text-sm text-muted">
        Add an event and distance when it is not already available in the race list.
      </p>

      <form action={createRace} className="mt-6 grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-ink sm:col-span-2">
          Race name
          <input className={inputClassName} maxLength={160} name="name" placeholder="e.g. Jakarta Marathon 2026" required type="text" />
        </label>

        <label className="block text-sm font-medium text-ink">
          Event date <FieldHelp label="Event date">The scheduled race day. It keeps the training program focused on the correct date.</FieldHelp>
          <input className={inputClassName} name="eventDate" required type="date" />
        </label>

        <label className="block text-sm font-medium text-ink">
          Distance (km) <FieldHelp label="Race distance">Enter the official race distance in kilometres.</FieldHelp>
          <input
            className={inputClassName}
            inputMode="decimal"
            min="0.001"
            name="distanceKm"
            placeholder="e.g. 21.0975"
            required
            step="any"
            type="number"
          />
          <span className="mt-1 block text-xs text-muted">Enter the distance in kilometers.</span>
        </label>

        <label className="block text-sm font-medium text-ink sm:col-span-2">
          Location (optional)
          <input className={inputClassName} maxLength={160} name="location" placeholder="e.g. Jakarta" type="text" />
        </label>

        <div className="sm:col-span-2">
          <button
            className="rounded-xl border border-accent px-4 py-2 text-sm font-semibold text-accent hover:bg-accent-soft"
            type="submit"
          >
            Create race
          </button>
        </div>
      </form>
    </section>
  );
}
