"use client";

import { useEffect, useState } from "react";

import { createActivity, updateActivity } from "@/src/features/activities/actions";
import { ACTIVITY_SPORT_TYPES, formatSportType } from "@/src/features/activities/format";
import type { Activity } from "@/src/features/activities/queries";
import { DurationFields } from "@/src/features/ui/duration-fields";
import { RpeSlider } from "@/src/features/ui/rpe-slider";
import { FieldHelp } from "@/src/features/ui/field-help";

function toLocalInputValue(date: Date) {
  const local = new Date(date.valueOf() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function ActivityForm({ activity }: { activity?: Activity }) {
  const [startedAt, setStartedAt] = useState("");
  const [timezoneOffset, setTimezoneOffset] = useState("0");
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const date = activity ? new Date(activity.started_at) : new Date();
    setStartedAt(toLocalInputValue(date));
    setTimezoneOffset(String(date.getTimezoneOffset()));
    setIsReady(true);
  }, [activity]);

  const action = activity ? updateActivity : createActivity;

  if (!isReady) {
    return <p className="text-sm text-muted">Preparing the activity form…</p>;
  }

  return (
    <form action={action} className="space-y-6">
      {activity ? <input name="activityId" type="hidden" value={activity.id} /> : null}
      <input name="timezoneOffsetMinutes" type="hidden" value={timezoneOffset} />

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-semibold text-ink">
          Activity name
          <input
            className="mt-2 w-full rounded-xl border border-line-strong px-3 py-2 font-normal"
            defaultValue={activity?.name ?? ""}
            maxLength={160}
            name="name"
            placeholder="Morning run"
            required
          />
        </label>
        <label className="text-sm font-semibold text-ink">
          Sport <FieldHelp label="Sport">Choose the activity type that best describes this session.</FieldHelp>
          <select
            className="mt-2 w-full rounded-xl border border-line-strong px-3 py-2 font-normal"
            defaultValue={activity?.sport_type ?? "RUNNING"}
            name="sportType"
          >
            {ACTIVITY_SPORT_TYPES.map((sportType) => (
              <option key={sportType} value={sportType}>
                {formatSportType(sportType)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-ink">
          Started at
          <input
            className="mt-2 w-full rounded-xl border border-line-strong px-3 py-2 font-normal"
            name="startedAt"
            onChange={(event) => {
              const value = event.target.value;
              setStartedAt(value);
              const selectedDate = new Date(value);
              if (!Number.isNaN(selectedDate.valueOf())) {
                setTimezoneOffset(String(selectedDate.getTimezoneOffset()));
              }
            }}
            required
            type="datetime-local"
            value={startedAt}
          />
        </label>
        <label className="text-sm font-semibold text-ink">
          Distance (km)
          <input
            className="mt-2 w-full rounded-xl border border-line-strong px-3 py-2 font-normal"
            defaultValue={activity?.distance_m === null ? "" : activity ? activity.distance_m / 1000 : ""}
            inputMode="decimal"
            name="distanceKm"
            placeholder="e.g. 7.39"
          />
        </label>
        <DurationFields defaultSeconds={activity?.duration_sec} format="clock" label="Duration" name="duration" />
        <div className="sm:col-span-2"><RpeSlider defaultValue={activity?.rpe} /></div>
      </div>

      <label className="block text-sm font-semibold text-ink">
        Private notes
        <textarea
          className="mt-2 min-h-28 w-full rounded-xl border border-line-strong px-3 py-2 font-normal"
          defaultValue={activity?.notes ?? ""}
          maxLength={4000}
          name="notes"
          placeholder="Add optional training notes..."
        />
        <span className="mt-1 block text-xs font-normal text-muted">
          A coach reviewing a session with this activity can see these notes.
        </span>
      </label>

      <button
        className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90"
        type="submit"
      >
        {activity ? "Save changes" : "Save activity"}
      </button>
    </form>
  );
}
