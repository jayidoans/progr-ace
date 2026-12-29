import assert from "node:assert/strict";
import test from "node:test";

import { encryptToken, decodeEncryptionKey, tokenEncryptionContext } from "./crypto";
import { runStravaMaintenance } from "./maintenance";

const key = Buffer.alloc(32, 7).toString("base64");
const athleteId = "athlete";

async function run(refreshStatus: number) {
  const refresh = await encryptToken("refresh", decodeEncryptionKey(key), tokenEncryptionContext(athleteId, "refresh"));
  const calls: string[] = [];
  const event = { id: 1, object_type: "athlete", object_id: 5, aspect_type: "update", owner_id: 5, revoked: true, attempts: 0, received_at: "" };
  const table = (name: string) => ({
    select: () => name === "strava_connections"
      ? { eq: () => ({ maybeSingle: async () => ({ data: { athlete_id: athleteId }, error: null }) }) }
      : { order: () => ({ order: () => ({ limit: async () => ({ data: [event], error: null }) }) }) },
    delete: () => ({ eq: async () => void calls.push("event done") }),
    update: () => ({ eq: async () => void calls.push("event kept") }),
  });
  const admin = {
    from: table,
    rpc: async (name: string) => {
      calls.push(name);
      return {
        error: null,
        data: name === "claim_strava_token_refresh"
          ? [{ refresh_state: "ACQUIRED", refresh_token_ciphertext: refresh.ciphertext, refresh_token_iv: refresh.iv, token_version: 2 }]
          : 0,
      };
    },
  };
  await runStravaMaintenance(
    { NEXT_PUBLIC_SUPABASE_URL: "", SUPABASE_SECRET_KEY: "", STRAVA_CLIENT_ID: "1", STRAVA_CLIENT_SECRET: "x", STRAVA_TOKEN_ENCRYPTION_KEY: key },
    async () => new Response("{}", { status: refreshStatus }),
    admin as unknown as Parameters<typeof runStravaMaintenance>[2],
  );
  return calls;
}

test("a rejected refresh confirms revocation and deletes the athlete's Strava data", async () => {
  const calls = await run(400);
  assert.equal(calls[0], "purge_expired_strava_data");
  assert.ok(calls.includes("delete_strava_data"));
  assert.ok(calls.includes("delete_strava_connection"));
  assert.ok(calls.includes("event done"));
});

test("a Strava outage keeps the data and retries the event", async () => {
  const calls = await run(503);
  assert.ok(!calls.includes("delete_strava_data"));
  assert.ok(calls.includes("event kept"));
});
