// App-level encryption for secrets at rest (OAuth access/refresh tokens).
//
// Tokens live in the users.connections JSONB blob; a DB leak would otherwise
// expose live credentials to users' Google/Meta/TikTok accounts. We envelope-
// encrypt them with AES-256-GCM before persisting and decrypt on use.
//
// Key: HALO_ENCRYPTION_KEY (hex/any string) if set, else derived from
// JWT_SECRET so local dev needs no extra config. Rotating the key orphans old
// ciphertext (decryptSecret returns null) — affected users simply re-link.
//
// Ciphertext is prefix-tagged ("enc:v1:"). Values without the prefix are
// treated as legacy plaintext and passed through, so existing tokens keep
// working and get upgraded the next time they're written.

import crypto from "node:crypto";
import { JWT_SECRET } from "./secret.js";

const ALGO = "aes-256-gcm";
const PREFIX = "enc:v1:";
const TOKEN_FIELDS = ["accessToken", "refreshToken"];

const KEY = (() => {
  const raw = process.env.HALO_ENCRYPTION_KEY;
  if (raw) {
    const buf = Buffer.from(raw, "hex");
    if (buf.length === 32) return buf;
    return crypto.createHash("sha256").update(raw).digest();
  }
  return crypto.createHash("sha256").update("halo-token-enc:" + JWT_SECRET).digest();
})();

export function encryptSecret(plaintext) {
  if (plaintext == null) return plaintext;
  const str = String(plaintext);
  if (str.startsWith(PREFIX)) return str; // already encrypted — idempotent
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, KEY, iv);
  const ct = Buffer.concat([cipher.update(str, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + Buffer.concat([iv, tag, ct]).toString("base64");
}

export function decryptSecret(value) {
  if (value == null || typeof value !== "string" || !value.startsWith(PREFIX)) {
    return value; // legacy plaintext or non-secret — pass through
  }
  try {
    const data = Buffer.from(value.slice(PREFIX.length), "base64");
    const iv = data.subarray(0, 12);
    const tag = data.subarray(12, 28);
    const ct = data.subarray(28);
    const decipher = crypto.createDecipheriv(ALGO, KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
  } catch {
    return null; // tampered or key rotated
  }
}

// Encrypt the sensitive fields of an OAuth connection before persisting.
// Idempotent: already-encrypted fields are left untouched.
export function encryptConnection(conn) {
  if (!conn) return conn;
  const out = { ...conn };
  for (const f of TOKEN_FIELDS) if (out[f] != null) out[f] = encryptSecret(out[f]);
  return out;
}
