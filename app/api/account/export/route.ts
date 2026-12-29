import { NextResponse } from "next/server";

import { getCurrentSession } from "@/src/features/auth/session";

export const runtime = "nodejs";

// The athlete's own copy of what ProgrACE holds (Strava API Policy 2.2). RLS applies.
export async function GET() {
  const { supabase, user } = await getCurrentSession();
  if (!user) return new NextResponse("Sign in first.", { status: 401 });
  const [profile, goals, activities, claims, consent, deletions] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("athlete_race_goals").select("*").eq("athlete_id", user.id),
    supabase.from("activities").select("*").eq("athlete_id", user.id),
    supabase.from("training_claims").select("*, evidence:claim_activities(activity_id), validation:claim_validations(*)").eq("athlete_id", user.id),
    supabase.from("strava_consents").select("*").eq("athlete_id", user.id),
    supabase.from("strava_deletion_log").select("*").eq("athlete_id", user.id),
  ]);
  if ([profile, goals, activities, claims, consent, deletions].some((result) => result.error)) {
    return new NextResponse("Your data could not be exported.", { status: 500 });
  }
  return NextResponse.json(
    {
      exportedAt: new Date().toISOString(),
      profile: profile.data,
      raceGoals: goals.data,
      activities: activities.data,
      sessions: claims.data,
      stravaConsent: consent.data,
      stravaDeletions: deletions.data,
    },
    { headers: { "Cache-Control": "no-store", "Content-Disposition": "attachment; filename=prograce-my-data.json" } },
  );
}
