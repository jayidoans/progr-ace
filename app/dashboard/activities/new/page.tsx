import { redirect } from "next/navigation";
import { PageHeader } from "@/src/features/ui/kit";

import { ActivityForm } from "@/src/features/activities/components/activity-form";
import { isDemoDeployment } from "@/src/features/demo/server";

const errors: Record<string, string> = {
  "invalid-activity": "Check the activity values and try again.",
  "create-failed": "The activity could not be saved.",
};

export default async function NewActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (isDemoDeployment()) redirect("/account/access-unavailable");
  const params = await searchParams;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader back={{ href: "/dashboard/activities", label: "Activities" }} description="Distance in kilometres, duration in hours, minutes and seconds." title="Add an activity" />
      {params.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{errors[params.error] ?? "The activity could not be saved."}</p> : null}
      <section className="rounded-2xl bg-surface p-6 border border-line"><ActivityForm /></section>

    </div>
  );
}
