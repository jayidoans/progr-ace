import { NextResponse, type NextRequest } from "next/server";

import { isDemoDeployment } from "@/src/features/demo/server";
import { webhookChallenge, webhookEventRow } from "@/src/features/strava/webhook";
import { createAdminClient } from "@/src/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (isDemoDeployment()) return new NextResponse("Not found", { status: 404 });
  const challenge = webhookChallenge(request.nextUrl.searchParams, process.env.STRAVA_WEBHOOK_VERIFY_TOKEN);
  if (!challenge) return new NextResponse("Forbidden", { status: 403 });
  return NextResponse.json({ "hub.challenge": challenge });
}

// Strava expects an answer within two seconds, so the cron does the work.
export async function POST(request: NextRequest) {
  if (isDemoDeployment()) return new NextResponse("Not found", { status: 404 });
  const row = webhookEventRow(await request.json().catch(() => null), process.env.STRAVA_WEBHOOK_SUBSCRIPTION_ID);
  if (!row) return new NextResponse("Ignored", { status: 200 });
  const { error } = await createAdminClient().from("strava_webhook_events").insert(row);
  return new NextResponse(error ? "Retry" : "OK", { status: error ? 500 : 200 });
}
