import { notFound, redirect } from "next/navigation";
import { isDemoDeployment } from "@/src/features/demo/server";
import { PageHeader } from "@/src/features/ui/kit";

import { ImportPreview } from "@/src/features/training-import/components";
import type { ImportIssue, NormalizedTrainingPlan } from "@/src/features/training-import/types";
import { getTrainingImportPreview } from "@/src/features/training/queries";

export default async function TrainingImportPreviewPage({ params, searchParams }: { params: Promise<{ previewId: string }>; searchParams: Promise<{ error?: string; detail?: string }> }) {
  if (isDemoDeployment()) redirect("/account/access-unavailable");
  const [{ previewId }, feedback] = await Promise.all([params, searchParams]);
  const preview = await getTrainingImportPreview(previewId);
  if (!preview) notFound();
  const errors: Record<string, string> = {
    "import-domain-invalid": "The plan contains a date or structure outside the selected program boundaries.",
    "import-expired": "This import preview has expired. Upload the workbook again.",
    "import-inactive-goal": "This Race Goal is no longer available for a new training program.",
    "import-failed": "The training plan could not be imported. Please review the file and try again.",
  };
  return <div className="mx-auto max-w-4xl space-y-6"><PageHeader back={{ href: "/dashboard/training", label: "Training" }} description="Check the weeks and sessions before adding the plan." title="Review your training plan" />{feedback.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{errors[feedback.error] ?? errors["import-failed"]}{feedback.detail ? ` ${feedback.detail}` : ""}</p> : null}<ImportPreview importedProgramId={preview.imported_program_id} plan={preview.payload as unknown as NormalizedTrainingPlan} previewId={preview.id} warnings={preview.warnings as unknown as ImportIssue[]} /></div>;
}
