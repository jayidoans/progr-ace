import { FieldHelp } from "@/src/features/ui/field-help";

const inputClassName =
  "mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-base text-gray-950 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";

export function TargetFinishFields({ totalSeconds }: { totalSeconds?: number | null }) {
  const parts = [
    { name: "targetFinishHours", label: "Hours", max: 999, value: totalSeconds ? Math.floor(totalSeconds / 3600) : "" },
    { name: "targetFinishMinutes", label: "Minutes", max: 59, value: totalSeconds ? Math.floor((totalSeconds % 3600) / 60) : "" },
    { name: "targetFinishSeconds", label: "Seconds", max: 59, value: totalSeconds ? totalSeconds % 60 : "" },
  ];
  return (
    <div>
      <span className="block text-sm font-medium text-gray-800">Target finish (optional) <FieldHelp label="Target finish">The finish time you are aiming for on race day.</FieldHelp></span>
      <div className="mt-2 grid grid-cols-3 gap-3">
        {parts.map((part) => (
          <label className="text-xs font-medium text-gray-600" key={part.name}>
            {part.label}
            <input className={inputClassName} defaultValue={part.value} inputMode="numeric" max={part.max} min={0} name={part.name} step={1} type="number" />
          </label>
        ))}
      </div>
      <span className="mt-1 block text-xs text-gray-500">Leave all three empty if you have no time goal.</span>
    </div>
  );
}
