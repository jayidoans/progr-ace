"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAuthenticatedSession } from "@/src/features/auth/session";
import { assertDemoFeatureAvailable } from "@/src/features/demo/server";
import { parseTargetFinishTime } from "@/src/features/race-goals/schemas";
import { personalRaceSchema, presetSelectionSchema } from "./preset";

const trainingPath = "/dashboard/training";

async function athleteContext() {
  assertDemoFeatureAvailable("domain-mutations");
  return requireAuthenticatedSession(trainingPath);
}

function refresh() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/race-goals");
  revalidatePath(trainingPath);
}

export async function selectTrainingPreset(formData: FormData) {
  const parsed = presetSelectionSchema.safeParse({
    presetCode: formData.get("presetCode"),
    raceGoalId: formData.get("raceGoalId"),
    durationWeeks: formData.get("durationWeeks"),
    runDays: formData.getAll("runDays"),
    longRunDay: formData.get("longRunDay"),
    weeklyDistanceKm: formData.get("weeklyDistanceKm"),
    recentLongRunKm: formData.get("recentLongRunKm"),
  });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    const code = field === "runDays" ? "preset-days" : field === "longRunDay" ? "preset-long-run-day" : "preset-invalid";
    redirect(`${trainingPath}?error=${code}`);
  }

  const { supabase } = await athleteContext();
  const { data: programId, error } = await supabase.rpc("select_training_preset", {
    p_preset_code: parsed.data.presetCode,
    p_race_goal_id: parsed.data.raceGoalId,
    p_duration_weeks: parsed.data.durationWeeks,
    p_run_days: parsed.data.runDays,
    p_long_run_day: parsed.data.longRunDay,
    p_weekly_distance_m: Math.round(parsed.data.weeklyDistanceKm * 1000),
    p_recent_long_run_m: Math.round(parsed.data.recentLongRunKm * 1000),
  });
  if (error || !programId) redirect(`${trainingPath}?error=preset-selection-failed`);
  refresh();
  redirect(`/dashboard/training/${programId}?message=preset-created`);
}

export async function choosePresetRace(formData: FormData) {
  const raceId = String(formData.get("raceId") ?? "");
  const target = parseTargetFinishTime(formData);
  if (!raceId || !target.success) redirect(`${trainingPath}?error=goal-invalid`);
  const { supabase } = await athleteContext();
  const { error } = await supabase.rpc("set_active_race_goal", {
    p_race_id: raceId,
    p_target_finish_time_sec: target.data,
  });
  if (error) redirect(`${trainingPath}?error=goal-failed`);
  refresh();
  redirect(`${trainingPath}?message=goal-set`);
}

export async function createPersonalRaceGoal(formData: FormData) {
  const parsed = personalRaceSchema.safeParse({
    distanceM: formData.get("distanceM"),
    eventDate: formData.get("eventDate"),
  });
  const target = parseTargetFinishTime(formData);
  if (!parsed.success || !target.success) redirect(`${trainingPath}?error=goal-invalid`);
  const { supabase } = await athleteContext();
  const { error } = await supabase.rpc("create_personal_race_goal", {
    p_distance_m: parsed.data.distanceM,
    p_event_date: parsed.data.eventDate,
    p_target_finish_time_sec: target.data,
  });
  if (error) redirect(`${trainingPath}?error=goal-failed`);
  refresh();
  redirect(`${trainingPath}?message=goal-set`);
}

export async function completeOwnPresetGoal(formData: FormData) {
  const goalId = String(formData.get("goalId") ?? "");
  const { supabase } = await athleteContext();
  const { error } = await supabase.rpc("complete_own_preset_race_goal", { p_race_goal_id: goalId });
  if (error) redirect("/dashboard/race-goals?error=goal-complete-failed");
  refresh();
  redirect("/dashboard/race-goals?message=goal-completed");
}

export async function cancelOwnPresetProgram(formData: FormData) {
  const programId = String(formData.get("programId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const { supabase } = await athleteContext();
  const { error } = await supabase.rpc("cancel_own_preset_program", {
    p_program_id: programId,
    p_reason: reason || undefined,
  });
  if (error) redirect(`${trainingPath}/${encodeURIComponent(programId)}?error=program-cancel-failed`);
  refresh();
  revalidatePath(`${trainingPath}/${programId}`);
  redirect(`${trainingPath}/${programId}?message=program-cancelled`);
}
