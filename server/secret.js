// Single source of truth for the JWT signing secret.
//
// Both auth.js (session cookies) and oauth.js (OAuth state + session cookies)
// MUST sign with the same secret, or tokens minted by one fail verification in
// the other. Previously they diverged: auth.js randomized a per-process secret
// while oauth.js fell back to the hard-coded, publicly-known "halo-dev-secret"
// — which would let anyone forge sessions if JWT_SECRET were missing in prod.

import crypto from "node:crypto";

const IS_PROD = !!process.env.VERCEL || process.env.NODE_ENV === "production";

function resolveSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;

  if (IS_PROD) {
    // Fail fast rather than silently signing with a guessable/ephemeral secret.
    throw new Error(
      "[secret] JWT_SECRET is not set. Refusing to start in production with an " +
      "insecure signing key. Generate one with `openssl rand -hex 32` and set it " +
      "as an env var.",
    );
  }

  // Local dev only: a single random secret, shared across this process.
  // Sessions won't survive a restart, but they can't be forged.
  console.warn(
    "[secret] JWT_SECRET is not set — using a random per-process secret. " +
    "Sessions will not survive a restart. Add JWT_SECRET to .env to persist them.",
  );
  return crypto.randomBytes(32).toString("hex");
}

export const JWT_SECRET = resolveSecret();
