import "server-only";

import { requireAuthenticatedSession } from "@/src/features/auth/session";
import { getApplicationToday } from "@/src/features/demo/server";
import { prescriptionComplianceState } from "@/src/features/evaluation/analytics";
import { pickFocusSession, pickLatestResult, weekDates } from "./athlete-week-model";

export async function getAthleteWeek(program: { id: string; tracking_start_date: string | null }) {
  const { supabase } = await requireAuthenticatedSession("/dashboard/training");
  const today = getApplicationToday();

  const { data, error } = await supabase
    .from("training_weeks")
    .select(`
      week_number, phase, start_date, end_date,
      prescriptions:training_prescriptions (
        id, scheduled_date, title, training_menu,
        components:prescription_components (id, target_distance_m, target_duration_sec, sequence_order),
        claims:training_claims (
          id, status, submitted_at,
          validation:claim_validations (
            result, evaluation_source,
            checks:validation_checks (check_type, target_value, actual_value)
          )
        )
      )
    `)
    .eq("training_program_id", program.id)
    .order("week_number");
  if (error) throw new Error("Unable to load this week's training.");

  const sessions = data.flatMap((week) => week.prescriptions.map((prescription) => {
    const state = prescriptionComplianceState(
      { ...prescription, claims: prescription.claims.map((claim) => ({ ...claim, evidence: [] })) },
      today,
      undefined,
      program.tracking_start_date,
    );
    const distance = prescription.claims[0]?.validation?.checks
      .find((check) => check.check_type === "DISTANCE");
    const targets = prescription.components.map((component) => component.target_distance_m);
    return {
      id: prescription.id,
      date: prescription.scheduled_date,
      title: prescription.title,
      menu: prescription.training_menu,
      state,
      distanceM: targets.length > 0 && targets.every((value) => value !== null)
        ? targets.reduce((total, value) => total + value!, 0)
        : null,
      scored: distance?.target_value && distance.actual_value !== null
        ? { actualM: distance.actual_value, targetM: distance.target_value }
        : null,
    };
  }));

  const focus = pickFocusSession(sessions, today);
  const shownDate = focus?.date ?? today;
  const week = data.find((item) => item.start_date <= shownDate && item.end_date >= shownDate) ?? data[0];
  if (!week) return null;

  return {
    today,
    focus,
    latest: pickLatestResult(sessions, today, focus),
    weekNumber: week.week_number,
    totalWeeks: data.length,
    phase: week.phase,
    days: weekDates(week.start_date).map((date) => ({
      date,
      sessions: sessions.filter((session) => session.date === date),
    })),
  };
}

export type AthleteWeek = NonNullable<Awaited<ReturnType<typeof getAthleteWeek>>>;
