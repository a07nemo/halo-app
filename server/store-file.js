import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const STATE_DIR = path.join(DATA_DIR, "state");
const SNAPSHOT_DIR = path.join(DATA_DIR, "snapshots");
const TOKENS_FILE = path.join(DATA_DIR, "tokens.json");

let dirEnsured = false;
async function ensureDirs() {
  if (dirEnsured) return;
  await fs.mkdir(STATE_DIR, { recursive: true });
  await fs.mkdir(SNAPSHOT_DIR, { recursive: true });
  dirEnsured = true;
}

const writeQueue = new Map();
function withLock(key, fn) {
  const prev = writeQueue.get(key) || Promise.resolve();
  const next = prev.catch(() => {}).then(fn);
  writeQueue.set(key, next.finally(() => {
    if (writeQueue.get(key) === next) writeQueue.delete(key);
  }));
  return next;
}

async function readJson(file, fallback) {
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    if (e.code === "ENOENT") return fallback;
    throw e;
  }
}

async function writeJsonAtomic(file, data) {
  const tmp = file + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, file);
}

export async function listUsers() {
  await ensureDirs();
  return readJson(USERS_FILE, []);
}

export async function findUserByEmail(email) {
  const users = await listUsers();
  return users.find(u => u.email.toLowerCase() === email.toLowerCase());
}

export async function findUserById(id) {
  const users = await listUsers();
  return users.find(u => u.id === id);
}

export async function findUserByConnection(provider, sub) {
  const users = await listUsers();
  return users.find(u => u.connections?.[provider]?.sub === sub);
}

export async function createUser(user) {
  return withLock("users", async () => {
    const users = await listUsers();
    if (users.some(u => u.email.toLowerCase() === user.email.toLowerCase())) {
      throw Object.assign(new Error("email already registered"), { code: "EMAIL_TAKEN" });
    }
    users.push(user);
    await writeJsonAtomic(USERS_FILE, users);
    return user;
  });
}

export async function updateUser(id, patch) {
  return withLock("users", async () => {
    const users = await listUsers();
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) throw new Error("user not found");
    users[idx] = { ...users[idx], ...patch };
    await writeJsonAtomic(USERS_FILE, users);
    return users[idx];
  });
}

export async function getState(userId) {
  return readJson(path.join(STATE_DIR, `${userId}.json`), null);
}

export async function setState(userId, state) {
  return withLock(`state:${userId}`, async () => {
    await writeJsonAtomic(path.join(STATE_DIR, `${userId}.json`), state);
  });
}

export async function saveStatSnapshot(userId, day, snapshot) {
  await ensureDirs();
  return withLock(`snap:${userId}`, async () => {
    const file = path.join(SNAPSHOT_DIR, `${userId}.json`);
    const rows = await readJson(file, []);
    const row = { day, followers: snapshot.followers ?? null, views: snapshot.views ?? null, platforms: snapshot.platforms || {} };
    const idx = rows.findIndex(r => r.day === day);
    if (idx === -1) rows.push(row); else rows[idx] = row;
    await writeJsonAtomic(file, rows);
  });
}

export async function getStatHistory(userId, limit = 90) {
  await ensureDirs();
  const rows = await readJson(path.join(SNAPSHOT_DIR, `${userId}.json`), []);
  return rows.sort((a, b) => a.day.localeCompare(b.day)).slice(-limit);
}

export async function createAuthToken({ tokenHash, userId, type, expiresAt }) {
  await ensureDirs();
  return withLock("tokens", async () => {
    const rows = await readJson(TOKENS_FILE, []);
    rows.push({ tokenHash, userId, type, expiresAt });
    await writeJsonAtomic(TOKENS_FILE, rows);
  });
}

export async function consumeAuthToken(tokenHash, type) {
  await ensureDirs();
  return withLock("tokens", async () => {
    const rows = await readJson(TOKENS_FILE, []);
    const now = Date.now();
    const idx = rows.findIndex(r => r.tokenHash === tokenHash && r.type === type && r.expiresAt > now);
    // Drop the matched token plus any expired ones (opportunistic cleanup).
    const kept = rows.filter((r, i) => i !== idx && r.expiresAt > now);
    await writeJsonAtomic(TOKENS_FILE, kept);
    return idx === -1 ? null : { userId: rows[idx].userId };
  });
}
