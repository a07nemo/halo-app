// Regression tests for B1: `currency` was silently dropped by the Postgres
// store (missing from the schema, COLUMN_MAP, and INSERT), so a creator's
// chosen currency reset to USD in production. These guard all three sites.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

// secret.js (imported transitively by crypto/store) needs a key to load.
process.env.JWT_SECRET ||= "test-secret";

const { rowToUser, COLUMN_MAP } = await import("../server/store-pg.js");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const storeSrc = await readFile(path.join(__dirname, "..", "server", "store-pg.js"), "utf8");

test("COLUMN_MAP includes currency so patchProfile can update it", () => {
  assert.equal(COLUMN_MAP.currency, "currency");
});

test("rowToUser surfaces the currency column", () => {
  const u = rowToUser({ id: "1", email: "a@b.c", name: "A", currency: "INR" });
  assert.equal(u.currency, "INR");
});

test("rowToUser defaults missing currency to USD", () => {
  const u = rowToUser({ id: "1", email: "a@b.c", name: "A" });
  assert.equal(u.currency, "USD");
});

test("schema and INSERT both carry the currency column", () => {
  // The bug was an omission from the SQL, which the pure-mapping tests above
  // can't see. Assert the column is present in the table and the INSERT.
  assert.match(storeSrc, /currency TEXT/, "users table is missing the currency column");
  assert.match(storeSrc, /INSERT INTO users \([^)]*\bcurrency\b/, "INSERT is missing currency");
});

// Optional: real round-trip when a Postgres test DB is configured. Skips
// cleanly in environments without one (e.g. local dev, plain CI).
const hasDb = !!(process.env.POSTGRES_URL || process.env.DATABASE_URL);
test("currency round-trips through Postgres", { skip: !hasDb }, async () => {
  const { createUser, findUserById, updateUser } = await import("../server/store-pg.js");
  const crypto = await import("node:crypto");
  const id = crypto.randomUUID();
  await createUser({ id, email: `${id}@test.local`, name: "Test", currency: "INR" });
  assert.equal((await findUserById(id)).currency, "INR");
  await updateUser(id, { currency: "GBP" });
  assert.equal((await findUserById(id)).currency, "GBP");
});
