import "server-only";

import { STRAVA_CONSENT_VERSION } from "@/src/features/strava/constants";
import { StravaIntegrationError } from "@/src/features/strava/errors";
import { requireAthleteSession } from "@/src/features/strava/repository";

export async function isCurrentAthleteStravaAllowed() {
  const { supabase } = await requireAthleteSession();
  const { data, error } = await supabase.rpc("current_user_strava_permission");
  if (error) throw new StravaIntegrationError("storage_failed", "Strava access could not be checked.");
  return data === true;
}

export async function requireStravaPermission() {
  if (!(await isCurrentAthleteStravaAllowed())) {
    throw new StravaIntegrationError("permission_denied", "Strava is not available for this account.");
  }
}

export async function hasCurrentStravaConsent() {
  const { supabase, user } = await requireAthleteSession();
  const { data, error } = await supabase
    .from("strava_consents")
    .select("version")
    .eq("athlete_id", user.id)
    .maybeSingle();
  if (error) throw new StravaIntegrationError("storage_failed", "Strava consent could not be checked.");
  return data?.version === STRAVA_CONSENT_VERSION;
}
