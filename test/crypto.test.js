// Tests for the at-rest encryption used on OAuth tokens (P0).

import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET ||= "test-secret";

const { encryptSecret, decryptSecret, encryptConnection } = await import("../server/crypto.js");

test("round-trips a secret", () => {
  const ct = encryptSecret("ya29.live-token");
  assert.ok(ct.startsWith("enc:v1:"));
  assert.equal(decryptSecret(ct), "ya29.live-token");
});

test("encryption is idempotent (won't double-encrypt)", () => {
  const once = encryptSecret("tok");
  assert.equal(encryptSecret(once), once);
});

test("legacy plaintext passes through decryptSecret unchanged", () => {
  assert.equal(decryptSecret("plain-legacy-token"), "plain-legacy-token");
});

test("tampered ciphertext fails closed (returns null)", () => {
  const ct = encryptSecret("tok");
  const tampered = ct.slice(0, -2) + (ct.endsWith("A") ? "B" : "A");
  assert.equal(decryptSecret(tampered), null);
});

test("encryptConnection encrypts only token fields, idempotently", () => {
  const c = encryptConnection({ sub: "x", name: "n", accessToken: "a", refreshToken: "r" });
  assert.equal(c.sub, "x");
  assert.equal(c.name, "n");
  assert.ok(c.accessToken.startsWith("enc:v1:"));
  assert.ok(c.refreshToken.startsWith("enc:v1:"));
  assert.equal(decryptSecret(c.accessToken), "a");
  // Re-running leaves already-encrypted fields intact.
  assert.deepEqual(encryptConnection(c), c);
});

test("null token fields are left alone", () => {
  const c = encryptConnection({ sub: "x", accessToken: "a", refreshToken: null });
  assert.equal(c.refreshToken, null);
});
