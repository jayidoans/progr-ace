"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { assertDemoFeatureAvailable } from "@/src/features/demo/server";

import {
  activityFormSchema,
  activityIdSchema,
  runNumbersSchema,
} from "@/src/features/activities/schemas";
import { prescriptionIdSchema } from "@/src/features/claims/schemas";
import { hasCurrentStravaConsent } from "@/src/features/strava/permission";
import { createClient } from "@/src/lib/supabase/server";

async function activityContext() {
  assertDemoFeatureAvailable("domain-mutations");
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=/dashboard/activities");
  return { supabase, user };
}

function activityInput(formData: FormData) {
  return {
    name: formData.get("name"),
    sportType: formData.get("sportType"),
    startedAt: formData.get("startedAt"),
    timezoneOffsetMinutes: formData.get("timezoneOffsetMinutes"),
    distanceKm: formData.get("distanceKm"),
    duration: formData.get("duration"),
    rpe: formData.get("rpe"),
    notes: formData.get("notes"),
  };
}

function activityValues(parsed: z.infer<typeof activityFormSchema>) {
  return {
    name: parsed.name,
    sport_type: parsed.sportType,
    started_at: parsed.startedAtIso,
    distance_m: parsed.distanceKm,
    duration_sec: parsed.duration,
    rpe: parsed.rpe,
    notes: parsed.notes,
  };
}

export async function createActivity(formData: FormData) {
  const parsed = activityFormSchema.safeParse(activityInput(formData));
  if (!parsed.success) redirect("/dashboard/activities/new?error=invalid-activity");
  const { supabase, user } = await activityContext();
  const { data, error } = await supabase
    .from("activities")
    .insert({ athlete_id: user.id, ...activityValues(parsed.data) })
    .select("id")
    .single();
  if (error || !data) redirect("/dashboard/activities/new?error=create-failed");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/activities");
  redirect(`/dashboard/activities/${data.id}?message=created`);
}

export async function updateActivity(formData: FormData) {
  const activityId = activityIdSchema.safeParse(formData.get("activityId"));
  const parsed = activityFormSchema.safeParse(activityInput(formData));
  if (!activityId.success || !parsed.success) {
    redirect("/dashboard/activities?error=invalid-activity");
  }
  const { supabase, user } = await activityContext();
  const { data, error } = await supabase
    .from("activities")
    .update(activityValues(parsed.data))
    .eq("id", activityId.data)
    .eq("athlete_id", user.id)
    .eq("source", "MANUAL")
    .select("id")
    .maybeSingle();
  if (error || !data) redirect(`/dashboard/activities/${activityId.data}/edit?error=update-failed`);
  revalidatePath("/dashboard/activities");
  revalidatePath(`/dashboard/activities/${activityId.data}`);
  redirect(`/dashboard/activities/${activityId.data}?message=updated`);
}

function runNumbers(formData: FormData) {
  return runNumbersSchema.safeParse({
    activityId: formData.get("activityId"),
    distanceKm: formData.get("distanceKm"),
    duration: formData.get("duration"),
    rpe: formData.get("rpe"),
    notes: formData.get("notes") ?? "",
  });
}

export async function confirmStravaActivity(formData: FormData) {
  const id = activityIdSchema.safeParse(formData.get("activityId"));
  if (!id.success) redirect("/dashboard/activities?error=invalid-activity");
  const prescription = prescriptionIdSchema.safeParse(formData.get("prescriptionId"));
  const back = `/dashboard/activities/${id.data}/confirm${prescription.success ? `?prescription=${prescription.data}&` : "?"}`;
  const parsed = runNumbers(formData);
  if (!parsed.success) redirect(`${back}error=invalid`);
  const { supabase } = await activityContext();
  if (!(await hasCurrentStravaConsent())) redirect("/dashboard/integrations/strava?error=consent_required");
  const { data, error } = await supabase.rpc("confirm_strava_activity", {
    p_activity_id: id.data,
    p_distance_m: parsed.data.distanceKm,
    p_duration_sec: parsed.data.duration,
    p_rpe: parsed.data.rpe,
    p_notes: parsed.data.notes,
  });
  if (error || !data) redirect(`${back}error=failed`);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/activities");
  redirect(prescription.success
    ? `/dashboard/training/prescriptions/${prescription.data}/claim`
    : `/dashboard/activities/${data}?message=confirmed`);
}

export async function refillRemovedActivity(formData: FormData) {
  const id = activityIdSchema.safeParse(formData.get("activityId"));
  if (!id.success) redirect("/dashboard/activities?error=invalid-activity");
  const parsed = runNumbers(formData);
  if (!parsed.success) redirect(`/dashboard/activities/${id.data}?error=invalid-numbers`);
  const { supabase } = await activityContext();
  const { error } = await supabase.rpc("refill_removed_activity", {
    p_activity_id: id.data,
    p_distance_m: parsed.data.distanceKm,
    p_duration_sec: parsed.data.duration,
    p_rpe: parsed.data.rpe,
  });
  if (error) redirect(`/dashboard/activities/${id.data}?error=refill-failed`);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/activities");
  revalidatePath(`/dashboard/activities/${id.data}`);
  redirect(`/dashboard/activities/${id.data}?message=refilled`);
}

export async function deleteActivity(formData: FormData) {
  const activityId = activityIdSchema.safeParse(formData.get("activityId"));
  if (!activityId.success) redirect("/dashboard/activities?error=invalid-activity");
  const { supabase, user } = await activityContext();
  const { data, error } = await supabase
    .from("activities")
    .delete()
    .eq("id", activityId.data)
    .eq("athlete_id", user.id)
    .eq("source", "MANUAL")
    .select("id")
    .maybeSingle();
  if (error || !data) redirect(`/dashboard/activities/${activityId.data}?error=delete-failed`);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/activities");
  redirect("/dashboard/activities?message=deleted");
}
