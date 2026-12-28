"use client";

import { useState } from "react";

import { submitClaim } from "@/src/features/claims/actions";

export function SubmitClaimForm({ claimId }: { claimId: string }) {
  const [confirmed, setConfirmed] = useState(false);

  if (!confirmed) {
    return (
      <button
        className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90"
        onClick={() => setConfirmed(true)}
        type="button"
      >
        Submit training session
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-warn-line bg-warn-soft p-4">
      <p className="text-sm font-semibold text-warn">
        After submission, this training session and its activities can no longer be edited.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <form action={submitClaim}>
          <input name="claimId" type="hidden" value={claimId} />
          <button
            className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90"
            type="submit"
          >
            Confirm submission
          </button>
        </form>
        <button
          className="rounded-xl border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink"
          onClick={() => setConfirmed(false)}
          type="button"
        >
          Keep editing
        </button>
      </div>
    </div>
  );
}
