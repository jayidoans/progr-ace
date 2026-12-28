import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/src/features/ui/kit";

import { ActivityForm } from "@/src/features/activities/components/activity-form";
import { getActivity } from "@/src/features/activities/queries";
import { isDemoDeployment } from "@/src/features/demo/server";

export default async function EditActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  if (isDemoDeployment()) redirect("/account/access-unavailable");
  const [{ id }, feedback] = await Promise.all([params, searchParams]);
  const activity = await getActivity(id);
  if (activity.source !== "MANUAL" || activity.claimUsage?.status === "SUBMITTED") notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader back={{ href: `/dashboard/activities/${activity.id}`, label: "Activity" }} title="Edit activity" />
      {feedback.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{feedback.error === "invalid-activity" ? "Check the activity values and try again." : "We couldn't update this activity. Please check the details and try again."}</p> : null}
      <section className="rounded-2xl bg-surface p-6 border border-line"><ActivityForm activity={activity} /></section>
    </div>
  );
}
