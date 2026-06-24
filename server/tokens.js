// Single-use, expiring tokens for password reset & email verification.
//
// Only the SHA-256 hash of a token is stored; the raw token lives only in the
// emailed link. Redeeming deletes the row (single use) and checks expiry.

import crypto from "node:crypto";
import { createAuthToken, consumeAuthToken } from "./store.js";

const TTL_MS = {
  password_reset: 60 * 60 * 1000,        // 1 hour
  email_verify: 24 * 60 * 60 * 1000,     // 24 hours
};

const hash = (raw) => crypto.createHash("sha256").update(raw).digest("hex");

export async function issueToken(userId, type) {
  const raw = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + (TTL_MS[type] || 60 * 60 * 1000);
  await createAuthToken({ tokenHash: hash(raw), userId, type, expiresAt });
  return raw;
}

// Returns { userId } and invalidates the token, or null if invalid/expired.
export async function redeemToken(raw, type) {
  if (!raw || typeof raw !== "string") return null;
  return consumeAuthToken(hash(raw), type);
}
