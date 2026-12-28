import Link from "next/link";
import { notFound } from "next/navigation";
import { getApplicationToday, getDemoEnvironment } from "@/src/features/demo/server";

import { FinishProgramForm } from "@/src/features/coaching/components/finish-program-form";
import { ProgramEvaluationOverview } from "@/src/features/evaluation/components/program-evaluation-overview";
import { getCoachProgramEvaluation } from "@/src/features/evaluation/queries";
import { TrainingSchedule } from "@/src/features/training/calendar/training-schedule";
import {
  measureRouteWorkflow,
  withPerformanceRequestContext,
} from "@/src/features/performance/diagnostics";
import { getServerPerformanceRequestContext } from "@/src/features/performance/request-context";
import { ProgramCancellationExperience } from "@/src/features/training-cancellation/components/program-cancellation-experience";
import { trainingProgramStatusLabel } from "@/src/features/training-cancellation/presentation";
import { formatTrainingDate } from "@/src/features/training/format";
import { outlineButton, PageHeader } from "@/src/features/ui/kit";
import { ComponentForm, PrescriptionForm, PublishProgramForm, WeekForm } from "@/src/features/training/programs/components/program-forms";
import { getTrainingProgram } from "@/src/features/training/queries";

const messages: Record<string,string> = {
  "program-copied":"Training program copied. Review the draft before publishing.",
  "program-created":"Draft program created.",
  "week-created":"Training week added.",
  "prescription-created":"Prescription and first component added.",
  "component-created":"Workout component added.",
  "program-published":"Program published to the athlete.",
  "preset-created":"Your plan is ready. Submit each session and it is scored automatically.",
  "import-confirmed":"XLSX imported as a draft program.",
  "import-already-confirmed":"This workbook was already imported.",
  "week-planning-started":"This week is ready for planning.",
  "next-week-started":"The next week is ready for planning.",
  "program-extended-next-week":"The program now runs through Race Day, and the next week is ready for planning.",
  "session-created":"Training session added to the draft week.",
  "session-updated":"Training session updated.",
  "session-deleted":"Training session removed from the draft week.",
  "published-session-created":"Training session added to the published schedule.",
  "published-session-updated":"Published training session updated.",
  "week-published":"Weekly training plan published to the Athlete.",
  "cancellation-requested":"Cancellation request sent.",
  "cancellation-approved":"Cancellation approved.",
  "cancellation-declined":"Cancellation request declined.",
  "program-cancelled":"Training program cancelled.",
  "activity-comment-saved":"Coach comment saved for the claimed Activity.",
  "week-review-saved":"Current week review saved.",
  "week-imported":"Weekly training sessions imported into the draft.",
  "schedule-revised":"The remaining training schedule was updated.",
};

const errors: Record<string, string> = {
  "empty-week":"Add at least one training session before publishing this week.",
  "invalid-session":"Check the session and workout details, then try again.",
  "session-create-failed":"The training session could not be added.",
  "session-update-failed":"The training session could not be updated.",
  "session-delete-failed":"The training session could not be deleted.",
  "published-session-create-failed":"The session could not be added. Only today or later in an authorized published week can be changed.",
  "published-session-update-failed":"The session could not be updated. Past or claimed sessions are locked.",
  "week-plan-failed":"Planning could not be started for this week.",
  "week-publish-failed":"This week could not be published.",
  "program-extension-failed":"The program could not be extended to Race Day.",
  "cancellation-request-failed":"The cancellation request could not be sent. It may already be waiting for review.",
  "cancellation-review-failed":"This cancellation request could not be reviewed. It may already have been reviewed.",
  "program-cancel-failed":"This program is no longer available for cancellation.",
  "invalid-activity-comment":"Add a Coach comment before saving.",
  "activity-comment-failed":"The Activity comment could not be saved. Confirm this is a submitted claim in the current week.",
  "invalid-week-review":"Choose a fulfillment rating from 0 to 10.",
  "week-review-failed":"The Current Week review could not be saved.",
  "invalid-week-import":"Choose an XLSX file for this draft week.",
  "unsafe-week-workbook":"The XLSX workbook failed security validation.",
  "week-import-parse-failed":"The XLSX workbook contains import errors.",
  "week-import-mismatch":"The workbook does not match this selected week.",
  "week-import-not-empty":"Weekly XLSX import is available only while the draft week has no sessions.",
  "week-import-unavailable":"Weekly XLSX import is not available for this week.",
  "week-import-failed":"The weekly training plan could not be imported.",
};

export default async function TrainingProgramPage({ params, searchParams }: { params: Promise<{ programId: string }>; searchParams: Promise<{ detail?: string; error?: string; message?: string; week?: string }> }) {
  const performance = await getServerPerformanceRequestContext("dashboard.training.program");
  const [{ programId }, feedback] = await Promise.all([params, searchParams]);
  const today = getApplicationToday();
  const demoMode = getDemoEnvironment().enabled;
  const focusNextWeek = feedback.message === "next-week-started" || feedback.message === "program-extended-next-week";
  const [data, evaluation] = await measureRouteWorkflow(
    withPerformanceRequestContext(
      { route: "dashboard.training.program", workflow: "training.program.page", operation: "route" },
      performance.context,
    ),
    () => Promise.all([
      getTrainingProgram(programId, feedback.week ?? null, focusNextWeek, today),
      getCoachProgramEvaluation(programId),
    ]),
    ([result]) => {
      const program = result.program;
      if (!program) return {};
      return {
        programs: 1,
        weeks: result.scheduleWeeks.length,
        prescriptions: program.weeks.reduce((total, week) => total + week.prescriptions.length, 0),
      };
    },
    performance.settings,
  );
  if (!data.program || !data.scheduleNavigation) notFound();
  const program = data.program;
  const canExtendToRaceDate = !demoMode && data.canPlan && program.end_date < program.race_goal.race.event_date && new Date(`${program.end_date}T00:00:00Z`).getUTCDay() === 0;
  const selectedWeek = data.scheduleWeeks.find((week) => week.start_date === data.scheduleNavigation?.selectedWeekStart);
  const nextWeek = data.scheduleWeeks.find((week) => week.start_date === data.scheduleNavigation?.nextWeekStart);
  return <div className="mx-auto max-w-4xl space-y-6"><PageHeader
      action={<div className="flex flex-wrap items-start gap-3">{!demoMode && data.canFinishProgram ? <FinishProgramForm athleteId={program.race_goal.athlete_id} goalId={program.race_goal.id} /> : null}{!demoMode && data.canPlan ? <Link className={outlineButton} href={`/dashboard/training/${program.id}/schedule-revision`}>Update remaining schedule</Link> : null}<Link className={outlineButton} href={`/dashboard/training/${program.id}/progress`}>Progress</Link>{!demoMode && data.canEdit ? <PublishProgramForm programId={program.id} /> : null}</div>}
      back={{ href: "/dashboard/training", label: "Training" }}
      description={<>{program.race_goal.athlete.full_name ?? "Athlete"} · {program.race_goal.race.name} · {formatTrainingDate(program.start_date)} – {formatTrainingDate(program.end_date)} · <span className="font-semibold text-ink">{program.race_goal.status === "COMPLETED" ? "Finished" : trainingProgramStatusLabel(program.status)}</span></>}
      title={program.name}
    />{feedback.message ? <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent" role="status">{messages[feedback.message] ?? "Training program updated."}{feedback.detail ? ` ${feedback.detail}` : ""}</p> : null}{feedback.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{errors[feedback.error] ?? "The requested draft change failed. Check dates, ordering, and required values."}{feedback.detail ? ` ${feedback.detail}` : ""}</p> : null}{evaluation ? <>{program.status === "CANCELLED" ? <p className="rounded-xl bg-sunken px-4 py-3 text-sm text-ink">Training scheduled after the program ended is not included in completion evaluation.</p> : null}<ProgramEvaluationOverview evaluation={evaluation} /></> : null}{data.canPlan || demoMode ? <div><h2 className="text-base font-semibold">Training schedule</h2><p className="mt-1 text-sm text-muted">{demoMode ? "Explore the synthetic published schedule. Editing is disabled in this demonstration." : "Plan your athlete's training schedule by importing a complete plan or adding training week by week."}</p></div> : null}{!selectedWeek ? <p className="rounded-2xl bg-surface p-6 text-sm text-muted border border-line">No training weeks fit within this program&apos;s date range.</p> : <TrainingSchedule activeMode={data.activeMode} canClaim={!demoMode && data.canClaim} canExtendToRaceDate={canExtendToRaceDate} canPlan={!demoMode && data.canPlan} canReviewCurrentWeek={!demoMode && data.canReviewCurrentWeek} cancelledAt={program.cancelled_at} navigation={data.scheduleNavigation} nextWeek={nextWeek} programId={program.id} today={today} week={selectedWeek} />}{!demoMode && data.canEdit && data.editingCatalog ? <details className="rounded-2xl border border-line bg-surface p-5"><summary className="cursor-pointer text-sm font-semibold">Add weeks and sessions by hand</summary><div className="mt-5 space-y-8"><div><h2 className="text-xl font-semibold">1. Add week</h2><p className="mt-1 text-sm text-muted">Weeks run Monday through Sunday; prescriptions may use any day.</p><div className="mt-4"><WeekForm programId={program.id} /></div></div><div className="border-t border-line pt-7"><h2 className="text-xl font-semibold">2. Add prescription</h2><p className="mt-1 text-sm text-muted">Only planned sessions become rows. Leave rest days empty.</p><div className="mt-4"><PrescriptionForm programId={program.id} weeks={data.editingCatalog.weeks} /></div></div><div className="border-t border-line pt-7"><h2 className="text-xl font-semibold">3. Add composite component</h2><p className="mt-1 text-sm text-muted">Add ordered detail such as warm-up, tempo, and cool-down.</p><div className="mt-4"><ComponentForm programId={program.id} weeks={data.editingCatalog.weeks} /></div></div></div></details> : null}<ProgramCancellationExperience athleteName={program.race_goal.athlete.full_name ?? "the athlete"} cancellationReason={program.cancellation_reason} cancelledAt={program.cancelled_at} canDeleteDraft={!demoMode && data.canDeleteDraft} canManage={!demoMode && data.canManageCancellation} canCancelOwn={!demoMode && data.canCancelOwnPreset} canRequest={!demoMode && data.canRequestCancellation} programId={program.id} requests={program.cancellation_requests} status={program.status} /></div>;
}
