import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { createUser, findUserByEmail, findUserById, updateUser } from "./store.js";
import { JWT_SECRET } from "./secret.js";
import { issueToken, redeemToken } from "./tokens.js";
import { sendMail } from "./mailer.js";

function baseUrl(req) {
  return process.env.OAUTH_BASE_URL || `${req.protocol}://${req.get("host")}`;
}

function htmlPage(title, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{font-family:system-ui,-apple-system,sans-serif;max-width:420px;margin:10vh auto;padding:0 24px;color:#1a1a1a}
input{display:block;width:100%;padding:12px;margin:10px 0;border:1px solid #ccc;border-radius:10px;font-size:16px;box-sizing:border-box}
button{width:100%;padding:12px;border:0;border-radius:10px;background:#111;color:#fff;font-size:16px;cursor:pointer}
.msg{padding:12px;border-radius:10px;background:#f3f3f3;margin:12px 0}</style></head><body>${body}</body></html>`;
}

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
  // Fire off a verification email (best-effort; never blocks signup).
  sendVerificationEmail(req, user).catch(e => console.error("[verify] send failed:", e.message));
  res.json({ user: publicUser(user) });
}

async function sendVerificationEmail(req, user) {
  // Skip placeholder emails minted for OAuth-only accounts (e.g. sub@tiktok.local).
  if (!user?.email || user.email.endsWith(".local")) return;
  const raw = await issueToken(user.id, "email_verify");
  const link = `${baseUrl(req)}/api/auth/verify-email?token=${raw}`;
  await sendMail({
    to: user.email,
    subject: "Verify your Halo email",
    text: `Welcome to Halo! Confirm your email to secure your account:\n${link}\n\nThis link expires in 24 hours.`,
  });
}

export async function requestEmailVerify(req, res) {
  if (req.user.emailVerified) return res.json({ ok: true, alreadyVerified: true });
  try { await sendVerificationEmail(req, req.user); } catch (e) { console.error("[verify] send failed:", e.message); }
  res.json({ ok: true });
}

export async function verifyEmail(req, res) {
  const result = await redeemToken(req.query.token, "email_verify");
  res.set("Content-Type", "text/html; charset=utf-8");
  if (!result) {
    return res.status(400).send(htmlPage("Link expired",
      `<div class="msg">This verification link is invalid or has expired.</div><a href="${baseUrl(req)}/app">Back to Halo</a>`));
  }
  await updateUser(result.userId, { emailVerified: true });
  res.send(htmlPage("Email verified",
    `<div class="msg">Your email is verified ✓</div><a href="${baseUrl(req)}/app#dashboard"><button>Go to Halo</button></a>`));
}

export async function requestPasswordReset(req, res) {
  const { email } = req.body || {};
  // Always 200 — never reveal whether an account exists for this address.
  if (email && typeof email === "string") {
    const user = await findUserByEmail(email);
    if (user) {
      try {
        const raw = await issueToken(user.id, "password_reset");
        const link = `${baseUrl(req)}/api/auth/reset?token=${raw}`;
        await sendMail({
          to: user.email,
          subject: "Reset your Halo password",
          text: `Reset your password with this link (valid 1 hour):\n${link}\n\nIf you didn't request this, you can ignore this email.`,
        });
      } catch (e) { console.error("[reset] send failed:", e.message); }
    }
  }
  res.json({ ok: true });
}

// Minimal self-contained reset form (no SPA dependency). Posts to the JSON API.
export function resetForm(req, res) {
  const token = String(req.query.token || "");
  res.set("Content-Type", "text/html; charset=utf-8").send(htmlPage("Reset password", `
<h2>Choose a new password</h2>
<div id="m" class="msg" style="display:none"></div>
<input id="pw" type="password" placeholder="New password (min 8 chars)" autocomplete="new-password">
<button id="go">Reset password</button>
<script>
const t=${JSON.stringify(token)};
document.getElementById('go').onclick=async()=>{
  const pw=document.getElementById('pw').value, m=document.getElementById('m');
  const r=await fetch('/api/auth/reset-password',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify({token:t,password:pw})});
  const b=await r.json().catch(()=>({}));
  m.style.display='block';
  if(r.ok){m.textContent='Password updated ✓ Redirecting…';location.href='/app#dashboard';}
  else{m.textContent=b.error||'Something went wrong.';}
};
</script>`));
}

export async function resetPassword(req, res) {
  const { token, password } = req.body || {};
  if (!password || password.length < 8) {
    return res.status(400).json({ error: "password must be at least 8 characters" });
  }
  const result = await redeemToken(token, "password_reset");
  if (!result) return res.status(400).json({ error: "this reset link is invalid or has expired" });
  const password_hash = await bcrypt.hash(password, 10);
  const updated = await updateUser(result.userId, { password_hash });
  if (!updated) return res.status(400).json({ error: "account no longer exists" });
  issueCookie(res, updated.id);
  res.json({ user: publicUser(updated) });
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
