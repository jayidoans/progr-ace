import { redirect } from "next/navigation";
import { PageHeader } from "@/src/features/ui/kit";
import { isDemoDeployment } from "@/src/features/demo/server";

import { CopyProgramList, ProgramForm } from "@/src/features/training/programs/components/program-forms";
import { getCopyableTrainingPrograms, getTrainingDashboardData } from "@/src/features/training/queries";

export default async function NewTrainingProgramPage({ searchParams }: { searchParams: Promise<{ error?: string; raceGoalId?: string }> }) {
  if (isDemoDeployment()) redirect("/account/access-unavailable");
  const [data, copyablePrograms, params] = await Promise.all([getTrainingDashboardData(), getCopyableTrainingPrograms(), searchParams]);
  if (!data.isAuthor) redirect("/dashboard/training");
  return <div className="mx-auto max-w-3xl"><PageHeader back={{ href: "/dashboard/training", label: "Training" }} description="Build a structured plan around an athlete's race goal." title="Create training program" />{params.error ? <p className="mt-5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{params.error === "copy-different-race" ? "The source and destination must belong to the same race." : params.error === "copy-inactive-goal" ? "This race goal is no longer available for a new training program." : params.error === "copy-unauthorized" ? "That training program is not available." : params.error === "copy-failed" ? "Unable to copy the training program. Please try again." : "Check the program details and date order, then try again."}</p> : null}<ProgramForm raceGoals={data.raceGoals} selectedRaceGoalId={params.raceGoalId} /><CopyProgramList destinationGoals={data.raceGoals} programs={copyablePrograms} /></div>;
}
