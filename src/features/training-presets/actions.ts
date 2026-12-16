"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAuthenticatedSession } from "@/src/features/auth/session";
import { assertDemoFeatureAvailable, getApplicationToday } from "@/src/features/demo/server";
import { halfMarathonRequestSchema, isHalfMarathonGoalEligible } from "./half-marathon";

const trainingPath = "/dashboard/training";

export async function requestHalfMarathonPreset(formData: FormData) {
  assertDemoFeatureAvailable("domain-mutations");
  const parsed = halfMarathonRequestSchema.safeParse({
    raceGoalId: formData.get("raceGoalId"),
    durationWeeks: formData.get("durationWeeks"),
    runningDays: formData.get("runningDays"),
    longRunDay: formData.get("longRunDay"),
    weeklyDistanceKm: formData.get("weeklyDistanceKm"),
    recentLongRunKm: formData.get("recentLongRunKm"),
  });
  if (!parsed.success) redirect(`${trainingPath}?error=preset-invalid`);

  const { supabase, user } = await requireAuthenticatedSession(trainingPath);
  const { data: goal, error: goalError } = await supabase.from("athlete_race_goals")
    .select("id, status, race:races (distance_m, event_date)")
    .eq("id", parsed.data.raceGoalId).eq("athlete_id", user.id).maybeSingle();
  if (goalError || !goal || !isHalfMarathonGoalEligible(goal, getApplicationToday(), parsed.data.durationWeeks)) {
    redirect(`${trainingPath}?error=preset-ineligible`);
  }

  const { error } = await supabase.rpc("request_half_marathon_preset", {
    p_race_goal_id: goal.id,
    p_duration_weeks: parsed.data.durationWeeks,
    p_running_days: parsed.data.runningDays,
    p_long_run_day: parsed.data.longRunDay,
    p_weekly_distance_m: Math.round(parsed.data.weeklyDistanceKm * 1000),
    p_recent_long_run_m: Math.round(parsed.data.recentLongRunKm * 1000),
  });
  if (error) redirect(`${trainingPath}?error=preset-request-failed`);
  revalidatePath(trainingPath);
  redirect(`${trainingPath}?message=preset-requested`);
}

export async function reviewHalfMarathonPreset(formData: FormData) {
  assertDemoFeatureAvailable("domain-mutations");
  const requestId = formData.get("requestId");
  const decision = formData.get("decision");
  if (typeof requestId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)
    || (decision !== "approve" && decision !== "decline")) {
    redirect(`${trainingPath}?error=preset-invalid`);
  }
  const { supabase } = await requireAuthenticatedSession(trainingPath);
  const { data, error } = await supabase.rpc("review_half_marathon_preset_request", {
    p_request_id: requestId,
    p_approve: decision === "approve",
  });
  if (error) redirect(`${trainingPath}?error=preset-review-failed`);
  revalidatePath(trainingPath);
  if (data) redirect(`/dashboard/training/${data}?message=program-created`);
  redirect(`${trainingPath}?message=preset-declined`);
}
