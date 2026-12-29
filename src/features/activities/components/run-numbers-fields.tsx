import { DurationFields } from "@/src/features/ui/duration-fields";
import { RpeSlider } from "@/src/features/ui/rpe-slider";

export function RunNumbersFields({ distanceM, durationSec }: { distanceM?: number | null; durationSec?: number | null }) {
  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-ink">Distance (km)
        <input className="mt-1 w-full rounded-xl border border-line-strong px-3 py-2 text-base font-normal" defaultValue={distanceM ? distanceM / 1000 : ""} inputMode="decimal" name="distanceKm" placeholder="e.g. 7.39" required />
      </label>
      <DurationFields defaultSeconds={durationSec} format="clock" label="Duration" name="duration" required />
      <RpeSlider />
    </div>
  );
}
