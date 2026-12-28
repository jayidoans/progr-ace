import Link from "next/link";

import { formatComponent, formatTrainingWeekRange } from "@/src/features/training/format";
import { AddAnotherWeekPlanner, DraftWeekPlanner, ExtendProgramPlanner, PublishedWeekEditor, UnplannedWeekPlanner } from "@/src/features/training/planner/weekly-planner";
import { isAfterCancellationBoundary } from "@/src/features/training-cancellation/presentation";
import { CoachCurrentWeekReview } from "@/src/features/training-review/components/coach-current-week-review";
import { AthleteWeekReview } from "@/src/features/training-review/components/athlete-week-review";
import type { TrainingScheduleWeek } from "@/src/features/training/queries";
import { deriveComplianceState } from "@/src/features/validation/engine/compliance";
import { distanceCompletion, validationLabel } from "@/src/features/validation/format";

type WeeklyTrainingCalendarProps = {
  activeMode?: "ATHLETE" | "COACH" | "ADMIN" | null;
  canClaim?: boolean;
  canPlan?: boolean;
  canReviewCurrentWeek?: boolean;
  isCurrent?: boolean;
  programId: string;
  today: string;
  week: TrainingScheduleWeek;
  weekContextLabel?: string;
  nextWeek?: TrainingScheduleWeek;
  canExtendToRaceDate?: boolean;
  cancelledAt?: string | null;
};

export function WeeklyTrainingCalendar({
  activeMode,
  canClaim = false,
  canPlan = false,
  canReviewCurrentWeek = false,
  isCurrent = false,
  programId,
  today,
  week,
  weekContextLabel,
  nextWeek,
  canExtendToRaceDate = false,
  cancelledAt = null,
}: WeeklyTrainingCalendarProps) {
  const start = new Date(`${week.start_date}T00:00:00Z`);
  const end = new Date(`${week.end_date}T00:00:00Z`);
  const dayCount = Math.round((end.valueOf() - start.valueOf()) / 86400000) + 1;
  const days = Array.from({ length: dayCount }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + index);
    const isoDate = date.toISOString().slice(0, 10);
    return {
      label: date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }).toUpperCase(),
      isoDate,
      day: date.getUTCDate(),
      isAfterCancellation: isAfterCancellationBoundary(isoDate, cancelledAt),
      prescriptions: week.prescriptions.filter((item) => item.scheduled_date === isoDate),
    };
  });
  const isCurrentCalendarWeek = week.start_date <= today && today <= week.end_date;
  const canReviewWeek = canReviewCurrentWeek
    && week.planning_status === "PUBLISHED"
    && week.start_date <= today;

  return (
    <section
      className={`rounded-2xl bg-surface p-5 border ${
        isCurrent
          ? activeMode === "ATHLETE"
            ? "border-accent"
            : "border-accent"
          : "border-line"
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          {weekContextLabel ? (
            <p className={`text-xs font-semibold ${activeMode === "ATHLETE" ? "text-accent" : "text-ink"}`}>
              {weekContextLabel}
            </p>
          ) : null}
          <h2 className="text-lg font-semibold text-ink">
            Week {week.week_number} · {formatTrainingWeekRange(week.start_date, week.end_date)}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {week.phase ? <p className="text-sm font-semibold text-accent">{week.phase}</p> : null}
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            week.planning_status === "PUBLISHED"
              ? "bg-accent-soft text-accent"
              : week.planning_status === "DRAFT"
                ? "bg-warn-soft text-warn"
                : "bg-sunken text-muted"
          }`}>{week.planning_status === "UNPLANNED" ? "Not planned" : week.planning_status === "DRAFT" ? "Draft" : "Published"}</span>
        </div>
      </div>
      {week.planning_status === "UNPLANNED" ? (
        canPlan ? <UnplannedWeekPlanner programId={programId} week={week} /> : (
          <p className="mt-4 rounded-xl bg-sunken px-4 py-5 text-sm text-muted">
            Training for this week has not been published yet.
          </p>
        )
      ) : <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {days.map((day) => (
          <div className={`min-h-36 rounded-xl border p-3 ${day.isAfterCancellation ? "border-line bg-sunken text-muted" : "border-line"}`} key={day.isoDate}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted">{day.label}</span>
              <span className="text-xs text-muted">{day.day}</span>
            </div>
            {day.prescriptions.length === 0 ? (
              day.isAfterCancellation ? <p className="mt-5 text-sm font-medium text-muted">No active training after program ended</p> :
              <p className="mt-5 text-sm font-medium text-muted">
                {week.planning_status === "PUBLISHED" ? "Rest day" : "No session yet"}
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {day.prescriptions.map((prescription) => (
                  <div key={prescription.id}>
                    {isAfterCancellationBoundary(prescription.scheduled_date, cancelledAt) ? <p className="text-xs font-semibold text-muted">Planned before cancellation</p> : null}
                    <span className="rounded-lg bg-accent-soft px-2 py-1 text-xs font-semibold text-accent">
                      {prescription.training_menu}
                    </span>
                    <p className="mt-2 text-sm font-semibold text-ink">{prescription.title}</p>
                    {prescription.components.map((component) => (
                      <p className="mt-1 text-xs leading-5 text-muted" key={component.id}>
                        {formatComponent(component)}
                      </p>
                    ))}
                    {prescription.claim ? (() => {
                      const compliance = deriveComplianceState(
                        prescription.scheduled_date,
                        prescription.claim,
                      );
                      const stateStyle =
                        compliance === "VERIFIED"
                          ? "bg-accent-soft text-accent"
                          : compliance === "PARTIAL" || compliance === "DRAFT"
                            ? "bg-warn-soft text-warn"
                            : compliance === "REJECTED" || compliance === "MISSED"
                              ? "bg-danger-soft text-danger"
                              : "bg-sunken text-ink";

                      return <Link
                        className={`mt-3 inline-flex rounded-xl px-2.5 py-1.5 text-xs font-semibold ${stateStyle}`}
                        href={`/dashboard/claims/${prescription.claim.id}`}
                      >
                        {compliance === "DRAFT" ? "Continue draft" : validationLabel(compliance)}
                      </Link>;
                    })() : canClaim && week.planning_status === "PUBLISHED" && !isAfterCancellationBoundary(prescription.scheduled_date, cancelledAt) ? (() => {
                      const compliance = deriveComplianceState(prescription.scheduled_date, null);
                      const stateStyle = compliance === "MISSED" ? "bg-danger-soft text-danger" : "bg-sunken text-ink";
                      return (
                        <div className="mt-3">
                          <span className={`inline-flex rounded-xl px-2.5 py-1.5 text-xs font-semibold ${stateStyle}`}>
                            {validationLabel(compliance)}
                          </span>
                          <Link
                            className="mt-2 block text-xs font-semibold text-accent"
                            href={`/dashboard/training/prescriptions/${prescription.id}/claim`}
                          >
                            Claim activity
                          </Link>
                        </div>
                      );
                    })() : null}
                    {prescription.claim?.validation ? (() => {
                      const distanceCheck = prescription.claim.validation.checks.find((check) =>
                        ["DISTANCE", "TOTAL_DISTANCE"].includes(check.check_type),
                      );
                      const completion = distanceCheck ? distanceCompletion(distanceCheck) : null;
                      const reason = prescription.claim.validation.checks.find(
                        (check) => check.result === "NOT_EVALUABLE",
                      )?.message;
                      return (
                        <div className="mt-2 text-xs text-muted">
                          {completion !== null ? <p>Distance completion: {completion}%</p> : null}
                          {prescription.claim.validation.result === "NEEDS_REVIEW" && reason ? (
                            <p className="mt-1 line-clamp-3">{reason}</p>
                          ) : null}
                        </div>
                      );
                    })() : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>}
      {canReviewWeek ? (
        <CoachCurrentWeekReview isCurrentWeek={isCurrentCalendarWeek} programId={programId} week={week} />
      ) : null}
      {activeMode === "ATHLETE" && canClaim && week.planning_status === "PUBLISHED" && week.review ? (
        <AthleteWeekReview review={week.review} weekId={week.id} />
      ) : null}
      {canPlan && week.planning_status === "DRAFT" ? (
        <DraftWeekPlanner programId={programId} week={week} />
      ) : null}
      {canPlan && week.planning_status === "PUBLISHED" && week.end_date >= today ? (
        <PublishedWeekEditor programId={programId} today={today} week={week} />
      ) : null}
      {canPlan && week.planning_status === "PUBLISHED" && nextWeek?.planning_status === "UNPLANNED" ? (
        <AddAnotherWeekPlanner programId={programId} week={nextWeek} />
      ) : null}
      {canPlan && week.planning_status === "PUBLISHED" && !nextWeek && canExtendToRaceDate ? (
        <ExtendProgramPlanner programId={programId} />
      ) : null}
    </section>
  );
}
