import { z } from "zod";

export const stravaWebhookEventSchema = z.object({
  object_type: z.enum(["activity", "athlete"]),
  object_id: z.number().int().positive().safe(),
  aspect_type: z.enum(["create", "update", "delete"]),
  owner_id: z.number().int().positive().safe(),
  subscription_id: z.number().int().positive().safe(),
  updates: z.record(z.string(), z.unknown()).optional(),
});

/** Strava's subscription handshake: echo the challenge only for our own token. */
export function webhookChallenge(params: URLSearchParams, verifyToken: string | undefined) {
  if (!verifyToken || params.get("hub.mode") !== "subscribe" || params.get("hub.verify_token") !== verifyToken) {
    return null;
  }
  return params.get("hub.challenge");
}

export function webhookEventRow(body: unknown, subscriptionId: string | undefined) {
  const parsed = stravaWebhookEventSchema.safeParse(body);
  if (!parsed.success || !subscriptionId || String(parsed.data.subscription_id) !== subscriptionId) return null;
  const { object_type, object_id, aspect_type, owner_id, updates } = parsed.data;
  return { object_type, object_id, aspect_type, owner_id, revoked: String(updates?.authorized) === "false" };
}
