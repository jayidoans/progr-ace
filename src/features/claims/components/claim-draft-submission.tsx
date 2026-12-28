"use client";

import { useRef } from "react";

import {
  submitClaimWithNote,
  updateClaimNote,
} from "@/src/features/claims/actions";

type ClaimDraftSubmissionProps = {
  athleteNote: string | null;
  canSubmit: boolean;
  claimId: string;
};

export function ClaimDraftSubmission({ athleteNote, canSubmit, claimId }: ClaimDraftSubmissionProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = `claim-submission-${claimId}`;

  return (
    <section className="w-full min-w-0 max-w-full rounded-2xl bg-surface p-4 border border-line sm:p-6" aria-labelledby={`training-note-${claimId}`}>
      <h2 className="text-xl font-semibold text-ink" id={`training-note-${claimId}`}>Training note</h2>
      <p className="mt-1 text-sm text-muted">
        Add any context about why the selected Activities represent this workout. This does not change the Activity notes.
      </p>
      <form action={updateClaimNote} className="mt-4 min-w-0 max-w-full">
        <input name="claimId" type="hidden" value={claimId} />
        <textarea
          className="min-h-28 w-full max-w-full rounded-xl border border-line-strong px-3 py-2 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent-soft"
          defaultValue={athleteNote ?? ""}
          maxLength={4000}
          name="athleteNote"
          placeholder="Add optional context about this training session."
        />
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button className="min-h-11 rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-accent hover:bg-accent-soft" type="submit">
            Save note
          </button>
          <button
            className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90 disabled:cursor-not-allowed disabled:bg-line"
            disabled={!canSubmit}
            onClick={() => dialogRef.current?.showModal()}
            type="button"
          >
            Submit training session
          </button>
          {!canSubmit ? <p className="text-sm text-muted">Add at least one Activity before submitting.</p> : null}
        </div>

        <dialog aria-labelledby={titleId} className="w-[calc(100%-2rem)] max-w-lg rounded-xl p-0 shadow-xl backdrop:bg-black/40" ref={dialogRef}>
          <div className="space-y-5 p-5 sm:p-6">
            <h3 className="text-xl font-semibold text-ink" id={titleId}>Have you claimed every Activity you need?</h3>
            <p className="text-sm leading-6 text-muted">
              After you submit, this training session and its selected Activities can no longer be changed.
            </p>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                className="min-h-11 rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink hover:bg-sunken"
                onClick={() => dialogRef.current?.close()}
                type="button"
              >
                No, keep reviewing
              </button>
              <button
                className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90"
                formAction={submitClaimWithNote}
                type="submit"
              >
                Yes, submit training
              </button>
            </div>
          </div>
        </dialog>
      </form>
    </section>
  );
}
