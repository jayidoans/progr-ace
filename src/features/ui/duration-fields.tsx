"use client";

import { useState } from "react";

type Part = "h" | "m" | "s";
type Parts = Record<Part, string>;

const LABELS: Record<Part, string> = { h: "Hours", m: "Minutes", s: "Seconds" };
const inputClass = "mt-1 w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-base font-normal text-ink";

function split(total: string, hasHours: boolean): Parts {
  const seconds = Number(total);
  if (total === "" || !Number.isFinite(seconds)) return { h: "", m: "", s: "" };
  return {
    h: hasHours ? String(Math.floor(seconds / 3600)) : "",
    m: String(hasHours ? Math.floor((seconds % 3600) / 60) : Math.floor(seconds / 60)),
    s: String(seconds % 60),
  };
}

function toSeconds(parts: Parts) {
  if (!parts.h && !parts.m && !parts.s) return "";
  return String(Number(parts.h) * 3600 + Number(parts.m) * 60 + Number(parts.s));
}

function toClock(parts: Parts) {
  if (!parts.h && !parts.m && !parts.s) return "";
  return `${Number(parts.h)}:${String(Number(parts.m)).padStart(2, "0")}:${String(Number(parts.s)).padStart(2, "0")}`;
}

/**
 * Separate number boxes for a duration or pace, because phone keypads have no colon.
 * With `name`, a hidden field submits the value as total seconds or as H:MM:SS.
 */
export function DurationFields({
  label,
  name,
  value,
  onChange,
  defaultSeconds,
  format = "seconds",
  hours = true,
  required = false,
}: {
  label: string;
  name?: string;
  /** Total seconds, for a controlled field. */
  value?: string;
  onChange?: (value: string) => void;
  defaultSeconds?: number | null;
  format?: "seconds" | "clock";
  hours?: boolean;
  required?: boolean;
}) {
  const [parts, setParts] = useState(() => split(value ?? (defaultSeconds ? String(defaultSeconds) : ""), hours));
  // Follow the parent when it replaces the value, for example after a row is removed.
  if (value !== undefined && value !== toSeconds(parts)) setParts(split(value, hours));
  const shown: Part[] = hours ? ["h", "m", "s"] : ["m", "s"];

  const change = (part: Part, next: string) => {
    const digits = next.replace(/\D/g, "").slice(0, part === "h" ? 3 : 2);
    const updated = { ...parts, [part]: part !== "h" && Number(digits) > 59 ? "59" : digits };
    setParts(updated);
    onChange?.(format === "clock" ? toClock(updated) : toSeconds(updated));
  };

  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink">{label}</legend>
      {name ? <input name={name} type="hidden" value={format === "clock" ? toClock(parts) : toSeconds(parts)} /> : null}
      <div className={`mt-1 grid gap-2 ${hours ? "grid-cols-3" : "grid-cols-2"}`}>
        {shown.map((part) => (
          <label className="text-xs font-medium text-muted" key={part}>
            {LABELS[part]}
            <input
              aria-label={`${label}: ${LABELS[part].toLowerCase()}`}
              className={inputClass}
              inputMode="numeric"
              onChange={(event) => change(part, event.target.value)}
              pattern="[0-9]*"
              placeholder="0"
              required={required && part === "m" && toSeconds(parts) === ""}
              type="text"
              value={parts[part]}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
