// Tests for single-use, expiring auth tokens (P3.13). Uses the file store
// (no POSTGRES_URL), writing under data/ — cleaned up at the end.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";

process.env.JWT_SECRET ||= "test-secret";
delete process.env.POSTGRES_URL;
delete process.env.DATABASE_URL;

const { issueToken, redeemToken } = await import("../server/tokens.js");
const { createAuthToken, consumeAuthToken } = await import("../server/store-file.js");

after(async () => { await rm(new URL("../data/tokens.json", import.meta.url), { force: true }); });

test("issued token redeems once and returns the user id", async () => {
  const raw = await issueToken("user-A", "password_reset");
  assert.deepEqual(await redeemToken(raw, "password_reset"), { userId: "user-A" });
});

test("a redeemed token cannot be reused (single-use)", async () => {
  const raw = await issueToken("user-B", "password_reset");
  await redeemToken(raw, "password_reset");
  assert.equal(await redeemToken(raw, "password_reset"), null);
});

test("token type must match", async () => {
  const raw = await issueToken("user-C", "email_verify");
  assert.equal(await redeemToken(raw, "password_reset"), null);
});

test("garbage / missing tokens redeem to null", async () => {
  assert.equal(await redeemToken("not-a-real-token", "password_reset"), null);
  assert.equal(await redeemToken(undefined, "password_reset"), null);
});

test("expired tokens are rejected", async () => {
  // Insert a pre-hashed token that already expired.
  const crypto = await import("node:crypto");
  const raw = "deadbeef";
  const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
  await createAuthToken({ tokenHash, userId: "user-D", type: "password_reset", expiresAt: Date.now() - 1000 });
  assert.equal(await consumeAuthToken(tokenHash, "password_reset"), null);
});
