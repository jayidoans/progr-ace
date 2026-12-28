import Link from "next/link";
import { redirect } from "next/navigation";

import { ClaimBuilder } from "@/src/features/claims/components/claim-builder";
import { isDemoDeployment } from "@/src/features/demo/server";
import { getClaimBuilder } from "@/src/features/claims/queries";

const errors: Record<string, string> = {
  "invalid-claim": "Select at least one valid activity and check the claim note.",
  "claim-create-failed":
    "The saved training session could not be created. The workout or selected activities may no longer be available.",
};

export default async function NewTrainingClaimPage({
  params,
  searchParams,
}: {
  params: Promise<{ prescriptionId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  if (isDemoDeployment()) redirect("/account/access-unavailable");
  const [{ prescriptionId }, feedback] = await Promise.all([params, searchParams]);
  const data = await getClaimBuilder(prescriptionId);
  if (data.existingClaimId) redirect(`/dashboard/claims/${data.existingClaimId}`);

  return (
    <div className="mx-auto w-full min-w-0 max-w-4xl space-y-7">
      <header className="min-w-0">
        <Link
          className="text-sm font-semibold text-accent"
          href={`/dashboard/training/${data.programId}`}
        >
          ← Training program
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Choose activities</h1>
        <p className="mt-3 break-words text-muted">
          Select the activities that represent this workout. You can check your selection before submitting it.
          {data.prescription.training_week.program.evaluation_mode === "AUTOMATIC" ? " This session is scored automatically." : null}
        </p>
      </header>

      {feedback.error ? (
        <p className="break-words rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
          {errors[feedback.error] ?? "The claim request failed."}
        </p>
      ) : null}

      <ClaimBuilder
        candidates={data.candidates}
        prescription={data.prescription}
        programId={data.programId}
      />
    </div>
  );
}
