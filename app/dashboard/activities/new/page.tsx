import Link from "next/link";
import { redirect } from "next/navigation";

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
      <header>
        <Link className="text-sm font-semibold text-accent" href="/dashboard/activities">← Activities</Link>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">Add manual activity</h1>
        <p className="mt-2 text-muted">Enter distance in kilometers and duration as hours, minutes, and seconds.</p>
      </header>
      {params.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{errors[params.error] ?? "The activity could not be saved."}</p> : null}
      <section className="rounded-2xl bg-surface p-6 border border-line"><ActivityForm /></section>

    </div>
  );
}
