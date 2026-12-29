import assert from "node:assert/strict";
import test from "node:test";

import { webhookChallenge, webhookEventRow } from "./webhook";

const event = { object_type: "athlete", object_id: 5, aspect_type: "update", owner_id: 5, subscription_id: 9, updates: { authorized: "false" } };

test("the handshake echoes the challenge only for the configured token", () => {
  const params = new URLSearchParams({ "hub.mode": "subscribe", "hub.verify_token": "secret", "hub.challenge": "abc" });
  assert.equal(webhookChallenge(params, "secret"), "abc");
  assert.equal(webhookChallenge(params, "other"), null);
  assert.equal(webhookChallenge(params, undefined), null);
});

test("events are accepted only for our subscription and revocation is recognised", () => {
  assert.equal(webhookEventRow(event, "9")?.revoked, true);
  assert.equal(webhookEventRow(event, "8"), null);
  assert.equal(webhookEventRow(event, undefined), null);
  assert.equal(webhookEventRow({ ...event, object_type: "club" }, "9"), null);
});
