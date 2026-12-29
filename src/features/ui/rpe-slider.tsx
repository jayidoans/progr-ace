"use client";

import { useState } from "react";

const EFFORT = ["Very easy", "Easy", "Easy", "Moderate", "Moderate", "Somewhat hard", "Hard", "Very hard", "Extremely hard", "All out"];

/** Effort from 1 to 10. Starts unset so the athlete has to choose it. */
export function RpeSlider({ defaultValue, name = "rpe" }: { defaultValue?: number | null; name?: string }) {
  const [value, setValue] = useState(defaultValue ? String(defaultValue) : "");
  return (
    <div className="relative">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-ink">Effort (RPE)</span>
        <span aria-live="polite" className="text-sm font-semibold tabular-nums">
          {value ? `${value}/10 · ${EFFORT[Number(value) - 1]}` : "Slide to rate"}
        </span>
      </div>
      <input
        aria-label="Effort from 1 to 10"
        aria-valuetext={value ? `${value} of 10` : "Not rated"}
        className={`mt-2 h-11 w-full accent-accent ${value ? "" : "opacity-60"}`}
        max={10}
        min={1}
        onChange={(event) => setValue(event.target.value)}
        onClick={(event) => setValue(event.currentTarget.value)}
        step={1}
        type="range"
        value={value || "5"}
      />
      <div aria-hidden className="flex justify-between text-xs text-muted"><span>1 easy</span><span>10 all out</span></div>
      {/* Lets the browser ask for a rating before the form is sent. */}
      <input aria-hidden className="sr-only" name={name} onChange={() => undefined} required tabIndex={-1} value={value} />
    </div>
  );
}
