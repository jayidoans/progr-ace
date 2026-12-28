import { notFound } from "next/navigation";

import { getCurrentUserRoles, requireAuthenticatedSession } from "@/src/features/auth/session";
import { isDemoDeployment } from "@/src/features/demo/server";
import { RESEARCH_SURVEY_VERSION } from "@/src/features/research-survey/domain";
import { setResearchSurveyCampaign } from "@/src/features/research-survey/admin-actions";

function localDateTimeValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const jakarta = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return jakarta.toISOString().slice(0, 16);
}

export default async function AdminSurveyPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  if (isDemoDeployment()) notFound();
  const { supabase } = await requireAuthenticatedSession("/dashboard/admin/survey");
  const roles = await getCurrentUserRoles();
  if (!roles.includes("ADMIN")) notFound();
  const [{ data: campaign, error }, params] = await Promise.all([
    supabase.from("research_survey_campaigns").select("is_open,closes_at,updated_at").eq("survey_version", RESEARCH_SURVEY_VERSION).single(),
    searchParams,
  ]);
  if (error || !campaign) throw new Error("Unable to load survey campaign.");
  const currentlyOpen = campaign.is_open && Boolean(campaign.closes_at && new Date(campaign.closes_at).getTime() > Date.now());
  const message = params.message === "opened" ? "Survey opened. Eligible Athlete and Coach accounts have been notified." : params.message === "closed" ? "Survey closed." : params.message === "save-failed" ? "Survey status could not be saved." : params.message === "invalid-close-date" ? "Set a future closing date before opening the survey." : null;
  return <div className="space-y-8"><header><h1 className="text-2xl font-semibold tracking-tight">Research Survey</h1><p className="mt-3 max-w-2xl text-muted">Open or close the research survey for all authenticated ProgrACE users. Opening a new campaign sends one application notification per account.</p></header>{message ? <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">{message}</p> : null}<section className="max-w-xl rounded-2xl bg-surface p-6 border border-line"><dl className="grid gap-4 text-sm sm:grid-cols-2"><div><dt className="font-semibold text-muted">Current status</dt><dd className="mt-1 font-semibold text-ink">{currentlyOpen ? "Open" : "Closed"}</dd></div><div><dt className="font-semibold text-muted">Closes (WIB)</dt><dd className="mt-1 font-semibold text-ink">{campaign.closes_at ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(campaign.closes_at)) : "Not set"}</dd></div></dl><form action={setResearchSurveyCampaign} className="mt-6 space-y-4 border-t border-line pt-6"><label className="block text-sm font-semibold text-ink">Closing date and time (WIB)<input className="mt-2 min-h-11 w-full rounded-xl border border-line-strong px-3 font-normal" defaultValue={localDateTimeValue(campaign.closes_at)} name="closesAt" type="datetime-local" /></label><div className="flex flex-wrap gap-3"><button className="min-h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-on-accent hover:opacity-90" name="isOpen" type="submit" value="true">Open survey</button><button className="min-h-11 rounded-xl border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-sunken" name="isOpen" type="submit" value="false">Close survey</button></div></form></section></div>;
}
