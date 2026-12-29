import Link from "next/link";
import { redirect } from "next/navigation";
import { outlineButton, PageHeader } from "@/src/features/ui/kit";
import { formatActivityDate } from "@/src/features/activities/format";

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
    <div className="mx-auto w-full min-w-0 max-w-3xl space-y-6">
      <PageHeader
        back={{ href: `/dashboard/training/${data.programId}`, label: "Plan" }}
        description={<>Pick the activities that match this session.{data.prescription.training_week.program.evaluation_mode === "AUTOMATIC" ? " It is scored automatically." : ""}</>}
        title="Log your session"
      />

      {feedback.error ? (
        <p className="break-words rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
          {errors[feedback.error] ?? "The claim request failed."}
        </p>
      ) : null}

      {data.stravaRuns.length > 0 ? (
        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-base font-semibold">From Strava</h2>
          <p className="mt-1 text-sm text-muted">Check the numbers and add your RPE to use a run.</p>
          <ul className="mt-3 divide-y divide-line">
            {data.stravaRuns.map((run) => (
              <li className="flex items-center justify-between gap-3 py-3" key={run.id}>
                <span className="min-w-0 text-sm"><span className="block truncate font-semibold">{run.name}</span><span className="text-xs text-muted">{formatActivityDate(run.started_at)}</span></span>
                <Link className={outlineButton} href={`/dashboard/activities/${run.id}/confirm?prescription=${prescriptionId}`}>Use this run</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ClaimBuilder
        candidates={data.candidates}
        prescription={data.prescription}
        programId={data.programId}
      />
    </div>
  );
}
