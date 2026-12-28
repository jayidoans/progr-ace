import { completeCoachedRaceGoal } from "@/src/features/race-goals/actions";
import { outlineButton, primaryButton } from "@/src/features/ui/kit";
import { SubmitButton } from "@/src/features/ui/submit-button";

/** Confirms, then closes the athlete's race goal so the program moves to history. */
export function FinishProgramForm({ athleteId, goalId }: { athleteId: string; goalId: string }) {
  return (
    <details className="text-sm">
      <summary className={`${outlineButton} cursor-pointer list-none`}>Finish program</summary>
      <p className="mt-3 max-w-xs text-muted">
        The race goal is marked completed and the program moves to History. Activities and results are kept.
      </p>
      <form action={completeCoachedRaceGoal} className="mt-3">
        <input name="athleteId" type="hidden" value={athleteId} />
        <input name="goalId" type="hidden" value={goalId} />
        <SubmitButton className={primaryButton} pendingLabel="Finishing…">Yes, finish it</SubmitButton>
      </form>
    </details>
  );
}
