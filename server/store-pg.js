// Postgres-backed store. Drop-in replacement for store-file.js.
// Uses POSTGRES_URL or DATABASE_URL.

import pg from "pg";
const { Pool } = pg;

let pool = null;
let migrated = false;

function getPool() {
  if (pool) return pool;
  const connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("POSTGRES_URL is not set; can't talk to the database");
  }
  pool = new Pool({
    connectionString,
    ssl: connectionString.includes("sslmode=disable") ? false : { rejectUnauthorized: false },
    max: 5,
  });
  return pool;
}

async function migrate() {
  if (migrated) return;
  const client = await getPool().connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT,
        name TEXT NOT NULL,
        handle TEXT,
        creator_type TEXT,
        niche TEXT,
        vibe TEXT DEFAULT 'sassy',
        theme TEXT DEFAULT 'sunrise',
        platforms JSONB DEFAULT '[]'::jsonb,
        goal TEXT,
        voice_sample TEXT DEFAULT '',
        currency TEXT DEFAULT 'USD',
        email_verified BOOLEAN DEFAULT FALSE,
        connections JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      -- Backfill for databases created before these columns existed.
      ALTER TABLE users ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'USD';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE;
      CREATE INDEX IF NOT EXISTS users_email_lower_idx ON users (LOWER(email));
      CREATE TABLE IF NOT EXISTS auth_tokens (
        token_hash TEXT PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS states (
        user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        state JSONB NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS stat_snapshots (
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        day DATE NOT NULL,
        followers BIGINT,
        views BIGINT,
        data JSONB NOT NULL DEFAULT '{}'::jsonb,
        captured_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (user_id, day)
      );
    `);
    migrated = true;
  } finally {
    client.release();
  }
}

async function q(text, params) {
  await migrate();
  return getPool().query(text, params);
}

// Map between DB rows (snake_case) and our app shape (camelCase).
export function rowToUser(r) {
  if (!r) return null;
  return {
    id: r.id,
    email: r.email,
    password_hash: r.password_hash,
    name: r.name,
    handle: r.handle,
    creatorType: r.creator_type,
    niche: r.niche,
    vibe: r.vibe,
    theme: r.theme,
    platforms: r.platforms || [],
    goal: r.goal,
    voiceSample: r.voice_sample || "",
    currency: r.currency || "USD",
    emailVerified: r.email_verified === true,
    connections: r.connections || {},
    created_at: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
  };
}

export const COLUMN_MAP = {
  email: "email",
  password_hash: "password_hash",
  name: "name",
  handle: "handle",
  creatorType: "creator_type",
  niche: "niche",
  vibe: "vibe",
  theme: "theme",
  platforms: "platforms",
  goal: "goal",
  voiceSample: "voice_sample",
  currency: "currency",
  emailVerified: "email_verified",
  connections: "connections",
};

const JSON_COLUMNS = new Set(["platforms", "connections"]);

export async function listUsers() {
  const r = await q("SELECT * FROM users ORDER BY created_at ASC");
  return r.rows.map(rowToUser);
}

export async function findUserByEmail(email) {
  const r = await q("SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1", [email]);
  return rowToUser(r.rows[0]);
}

export async function findUserById(id) {
  const r = await q("SELECT * FROM users WHERE id = $1 LIMIT 1", [id]);
  return rowToUser(r.rows[0]);
}

export async function findUserByConnection(provider, sub) {
  const r = await q(
    `SELECT * FROM users WHERE connections -> $1 ->> 'sub' = $2 LIMIT 1`,
    [provider, sub],
  );
  return rowToUser(r.rows[0]);
}

export async function createUser(user) {
  try {
    const r = await q(
      `INSERT INTO users (id, email, password_hash, name, handle, creator_type, niche, vibe, theme, platforms, goal, voice_sample, currency, connections, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [
        user.id, user.email, user.password_hash, user.name,
        user.handle || "", user.creatorType || null, user.niche || null,
        user.vibe || "sassy", user.theme || "sunrise",
        JSON.stringify(user.platforms || []),
        user.goal || null,
        user.voiceSample || "",
        user.currency || "USD",
        JSON.stringify(user.connections || {}),
        user.created_at || new Date().toISOString(),
      ],
    );
    return rowToUser(r.rows[0]);
  } catch (e) {
    if (e.code === "23505") {
      throw Object.assign(new Error("email already registered"), { code: "EMAIL_TAKEN" });
    }
    throw e;
  }
}

export async function updateUser(id, patch) {
  const sets = [];
  const values = [];
  let i = 1;
  for (const [k, v] of Object.entries(patch)) {
    const col = COLUMN_MAP[k];
    if (!col) continue;
    sets.push(`${col} = $${i++}`);
    values.push(JSON_COLUMNS.has(k) ? JSON.stringify(v ?? (k === "platforms" ? [] : {})) : v);
  }
  if (!sets.length) {
    return findUserById(id);
  }
  values.push(id);
  const r = await q(
    `UPDATE users SET ${sets.join(", ")} WHERE id = $${i} RETURNING *`,
    values,
  );
  if (!r.rowCount) throw new Error("user not found");
  return rowToUser(r.rows[0]);
}

export async function getState(userId) {
  const r = await q("SELECT state FROM states WHERE user_id = $1 LIMIT 1", [userId]);
  return r.rows[0]?.state || null;
}

export async function setState(userId, state) {
  await q(
    `INSERT INTO states (user_id, state, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (user_id) DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()`,
    [userId, JSON.stringify(state)],
  );
}

export async function saveStatSnapshot(userId, day, snapshot) {
  await q(
    `INSERT INTO stat_snapshots (user_id, day, followers, views, data, captured_at)
     VALUES ($1, $2, $3, $4, $5, NOW())
     ON CONFLICT (user_id, day) DO UPDATE
       SET followers = EXCLUDED.followers, views = EXCLUDED.views,
           data = EXCLUDED.data, captured_at = NOW()`,
    [userId, day, snapshot.followers ?? null, snapshot.views ?? null, JSON.stringify(snapshot.platforms || {})],
  );
}

export async function createAuthToken({ tokenHash, userId, type, expiresAt }) {
  await q(
    `INSERT INTO auth_tokens (token_hash, user_id, type, expires_at)
     VALUES ($1, $2, $3, to_timestamp($4 / 1000.0))
     ON CONFLICT (token_hash) DO NOTHING`,
    [tokenHash, userId, type, expiresAt],
  );
}

export async function consumeAuthToken(tokenHash, type) {
  // Single-use: delete on read, and only if unexpired.
  const r = await q(
    `DELETE FROM auth_tokens WHERE token_hash = $1 AND type = $2 AND expires_at > NOW()
     RETURNING user_id`,
    [tokenHash, type],
  );
  return r.rows[0] ? { userId: r.rows[0].user_id } : null;
}

export async function getStatHistory(userId, limit = 90) {
  const r = await q(
    `SELECT day, followers, views, data FROM stat_snapshots
     WHERE user_id = $1 ORDER BY day DESC LIMIT $2`,
    [userId, limit],
  );
  return r.rows
    .map(row => ({
      day: row.day instanceof Date ? row.day.toISOString().slice(0, 10) : String(row.day).slice(0, 10),
      followers: row.followers == null ? null : Number(row.followers),
      views: row.views == null ? null : Number(row.views),
      platforms: row.data || {},
    }))
    .reverse(); // chronological for charting
}
