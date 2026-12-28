"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAuthenticatedSession } from "@/src/features/auth/session";
import { assertDemoFeatureAvailable } from "@/src/features/demo/server";

const profilePath = "/dashboard/profile";

async function changeCoach(fn: "add_my_coach" | "remove_my_coach", formData: FormData) {
  assertDemoFeatureAvailable("domain-mutations");
  const coachId = z.string().uuid().safeParse(formData.get("coachId"));
  if (!coachId.success) redirect(`${profilePath}?coach=failed`);
  const { supabase } = await requireAuthenticatedSession(profilePath);
  const { error } = await supabase.rpc(fn, { p_coach_id: coachId.data });
  if (error) redirect(`${profilePath}?coach=failed`);
  revalidatePath("/dashboard", "layout");
  redirect(`${profilePath}?coach=${fn === "add_my_coach" ? "added" : "removed"}`);
}

export async function addCoach(formData: FormData) {
  await changeCoach("add_my_coach", formData);
}

export async function removeCoach(formData: FormData) {
  await changeCoach("remove_my_coach", formData);
}
