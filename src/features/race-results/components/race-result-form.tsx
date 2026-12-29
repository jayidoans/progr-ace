"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createRaceResult, updateRaceResult } from "@/src/features/race-results/actions";
import type { RaceResultContext, RaceResultStatus } from "@/src/features/race-results/domain";
import { formatDurationInput, parseDurationInput, raceResultStatusLabel } from "@/src/features/race-results/presentation";
import { DurationFields } from "@/src/features/ui/duration-fields";

const inputClass = "mt-2 w-full rounded-xl border border-line-strong px-3 py-2 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft";

export function RaceResultForm({ goalId, existing, onCancel }: { goalId: string; existing?: RaceResultContext | null; onCancel?: () => void }) {
  const [status, setStatus] = useState<RaceResultStatus>(existing?.status ?? "FINISHED");
  const [duration, setDuration] = useState(formatDurationInput(existing?.finishTimeSec ?? null));
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const finishTimeSec = status === "FINISHED" ? parseDurationInput(duration) : null;
    if (status === "FINISHED" && finishTimeSec === null) {
      setError("Enter your finish time.");
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        if (existing) await updateRaceResult(existing.id, { status, finishTimeSec, notes });
        else await createRaceResult(goalId, { status, finishTimeSec, notes });
        onCancel?.();
        router.refresh();
      } catch (actionError) {
        const message = actionError instanceof Error ? actionError.message : "The race result could not be saved.";
        setError(message.includes("before race day") ? "Race Result is available on or after Race Day." : message.includes("already exists") ? "A Race Result already exists for this goal. Refresh and review it." : "The Race Result could not be saved. Check your details and access.");
      }
    });
  }

  return <form className="mt-5 space-y-5" onSubmit={submit}>
    <fieldset><legend className="text-sm font-medium text-ink">Outcome</legend><div className="mt-2 grid gap-2 sm:grid-cols-3">{(["FINISHED", "DNF", "DNS"] as const).map((option) => <label className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm ${status === option ? "border-accent bg-accent-soft text-accent" : "border-line-strong text-ink"}`} key={option}><input checked={status === option} className="accent-accent" name="status" onChange={() => { setStatus(option); if (option !== "FINISHED") setDuration(""); }} type="radio" value={option} />{raceResultStatusLabel(option)}</label>)}</div></fieldset>
    {status === "FINISHED" ? <div><DurationFields defaultSeconds={existing?.finishTimeSec} format="clock" label="Finish time" onChange={setDuration} required /><span className="mt-1 block text-xs text-muted">The race duration, not a clock time.</span></div> : null}
    <label className="block text-sm font-medium text-ink">Notes (optional)<textarea className={inputClass} maxLength={2000} onChange={(event) => setNotes(event.target.value)} placeholder="Add optional race-day notes..." rows={4} value={notes} /></label>
    {error ? <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p> : null}
    <div className="flex flex-wrap gap-3"><button className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90 disabled:cursor-not-allowed disabled:bg-line" disabled={pending} type="submit">{pending ? "Saving…" : existing ? "Save Race Result" : "Record Race Result"}</button>{onCancel ? <button className="min-h-11 rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink hover:bg-sunken" disabled={pending} onClick={onCancel} type="button">Cancel</button> : null}</div>
  </form>;
}
