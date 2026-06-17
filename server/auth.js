import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { createUser, findUserByEmail, findUserById, updateUser } from "./store.js";
import { JWT_SECRET } from "./secret.js";

const COOKIE_NAME = "halo_session";
const IS_PROD = !!process.env.VERCEL || process.env.NODE_ENV === "production";
const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  maxAge: 30 * 24 * 60 * 60 * 1000,
  secure: IS_PROD,
};

function publicUser(u) {
  if (!u) return null;
  const { password_hash, connections, ...rest } = u;
  // Strip access/refresh tokens but keep "is connected" metadata.
  const safeConnections = {};
  if (connections) {
    for (const [k, c] of Object.entries(connections)) {
      safeConnections[k] = {
        connected: !!c?.sub,
        name: c?.name || null,
        email: c?.email || null,
        avatar: c?.avatar || null,
        connectedAt: c?.connectedAt || null,
      };
    }
  }
  return { ...rest, connections: safeConnections };
}

function issueCookie(res, userId) {
  const token = jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: "30d" });
  res.cookie(COOKIE_NAME, token, COOKIE_OPTS);
}

export function clearCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: "/" });
}

export async function authMiddleware(req, _res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (token) {
    try {
      const { sub } = jwt.verify(token, JWT_SECRET);
      const user = await findUserById(sub);
      if (user) req.user = user;
    } catch (e) { /* invalid token: ignore */ }
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "not authenticated" });
  next();
}

export async function signup(req, res) {
  const { email, password, name, handle, creatorType, niche, vibe, theme, platforms, goal, voiceSample, currency } = req.body || {};
  if (!email || !password || !name) {
    return res.status(400).json({ error: "name, email, and password are required" });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: "password must be at least 8 characters" });
  }
  const existing = await findUserByEmail(email);
  if (existing) return res.status(409).json({ error: "an account with that email already exists" });

  const password_hash = await bcrypt.hash(password, 10);
  const user = {
    id: crypto.randomUUID(),
    email: email.trim(),
    password_hash,
    name: name.trim(),
    handle: (handle || "").replace(/^@/, "").trim(),
    creatorType: creatorType || null,
    niche: niche || null,
    vibe: vibe || "sassy",
    theme: theme || "sunrise",
    platforms: Array.isArray(platforms) ? platforms : [],
    goal: goal || null,
    voiceSample: (voiceSample || "").slice(0, 8000),
    currency: (typeof currency === "string" && currency.length === 3) ? currency.toUpperCase() : "USD",
    created_at: new Date().toISOString(),
  };
  try {
    await createUser(user);
  } catch (e) {
    if (e.code === "EMAIL_TAKEN") return res.status(409).json({ error: "an account with that email already exists" });
    throw e;
  }
  issueCookie(res, user.id);
  res.json({ user: publicUser(user) });
}

export async function signin(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "email and password are required" });
  const user = await findUserByEmail(email);
  if (!user) return res.status(401).json({ error: "invalid email or password" });
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: "invalid email or password" });
  issueCookie(res, user.id);
  res.json({ user: publicUser(user) });
}

export async function me(req, res) {
  if (!req.user) return res.status(401).json({ error: "not authenticated" });
  res.json({ user: publicUser(req.user) });
}

export async function signout(_req, res) {
  clearCookie(res);
  res.json({ ok: true });
}

export async function patchProfile(req, res) {
  const allowed = ["name", "handle", "vibe", "theme", "creatorType", "niche", "platforms", "goal", "voiceSample", "currency"];
  const patch = {};
  for (const k of allowed) if (k in (req.body || {})) {
    let v = req.body[k];
    if (k === "voiceSample") v = String(v || "").slice(0, 8000);
    patch[k] = v;
  }
  const updated = await updateUser(req.user.id, patch);
  res.json({ user: publicUser(updated) });
}
