// Generic OAuth 2.0 handler for Google, Instagram, TikTok.
//
// Each provider requires:
//   - Developer-app registration (the user does this — see OAUTH_SETUP.md)
//   - CLIENT_ID + CLIENT_SECRET in .env
//   - A registered redirect URL: ${OAUTH_BASE_URL}/api/oauth/<provider>/callback
//
// Sign-in vs link:
//   - If user is already signed in when they hit /start, the connection is linked to their account.
//   - If no session, Google connection signs them in (or creates an account using Google email).
//   - Instagram and TikTok require an existing account (we link only).

import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { createUser, findUserByConnection, findUserByEmail, updateUser } from "./store.js";
import { JWT_SECRET } from "./secret.js";
import { encryptConnection } from "./crypto.js";

const STATE_COOKIE = "halo_oauth_state";
const STATE_MAX_AGE = 10 * 60 * 1000; // 10 min
const IS_PROD = !!process.env.VERCEL || process.env.NODE_ENV === "production";

function baseUrl(req) {
  return process.env.OAUTH_BASE_URL || `${req.protocol}://${req.get("host")}`;
}

function callbackUrl(req, provider) {
  return `${baseUrl(req)}/api/oauth/${provider}/callback`;
}

const PROVIDERS = {
  google: {
    label: "Google",
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    userInfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
    // youtube.readonly unlocks real channel stats (subscribers/views/videos).
    // include_granted_scopes lets us ask incrementally without losing prior grants.
    scopes: ["openid", "email", "profile", "https://www.googleapis.com/auth/youtube.readonly"],
    extraAuthParams: { access_type: "offline", prompt: "consent", include_granted_scopes: "true" },
    canSignIn: true,
    parseUser: (info) => ({
      sub: info.sub,
      email: info.email,
      name: info.name,
      avatar: info.picture,
    }),
  },
  instagram: {
    label: "Instagram",
    // Instagram Login via Facebook Login for Business (Graph API).
    authUrl: "https://www.facebook.com/v21.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v21.0/oauth/access_token",
    userInfoUrl: "https://graph.facebook.com/v21.0/me?fields=id,name",
    scopes: ["instagram_basic", "pages_show_list"],
    canSignIn: false,
    parseUser: (info) => ({
      sub: String(info.id),
      name: info.name || null,
    }),
  },
  tiktok: {
    label: "TikTok",
    authUrl: "https://www.tiktok.com/v2/auth/authorize/",
    tokenUrl: "https://open.tiktokapis.com/v2/oauth/token/",
    userInfoUrl: "https://open.tiktokapis.com/v2/user/info/?fields=open_id,union_id,avatar_url,display_name",
    scopes: ["user.info.basic"],
    canSignIn: false,
    // TikTok uses client_key not client_id; handled in start/exchange below.
    parseUser: (info) => {
      const u = info.data?.user || {};
      return {
        sub: u.open_id,
        name: u.display_name || null,
        avatar: u.avatar_url || null,
      };
    },
  },
};

function isConfigured(provider) {
  if (provider === "google") return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  if (provider === "instagram") return !!(process.env.INSTAGRAM_CLIENT_ID && process.env.INSTAGRAM_CLIENT_SECRET);
  if (provider === "tiktok") return !!(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET);
  return false;
}

function clientCredsFor(provider) {
  if (provider === "google") return { id: process.env.GOOGLE_CLIENT_ID, secret: process.env.GOOGLE_CLIENT_SECRET };
  if (provider === "instagram") return { id: process.env.INSTAGRAM_CLIENT_ID, secret: process.env.INSTAGRAM_CLIENT_SECRET };
  if (provider === "tiktok") return { id: process.env.TIKTOK_CLIENT_KEY, secret: process.env.TIKTOK_CLIENT_SECRET };
  return { id: null, secret: null };
}

function signState(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "10m" });
}
function verifyState(token) {
  try { return jwt.verify(token, JWT_SECRET); } catch { return null; }
}

export function listConnectionStatus(user) {
  const out = {};
  for (const key of Object.keys(PROVIDERS)) {
    out[key] = {
      label: PROVIDERS[key].label,
      configured: isConfigured(key),
      connected: !!(user?.connections?.[key]?.sub),
      account: user?.connections?.[key] ? {
        name: user.connections[key].name,
        email: user.connections[key].email,
        connectedAt: user.connections[key].connectedAt,
      } : null,
    };
  }
  return out;
}

export async function startOAuth(req, res) {
  const provider = req.params.provider;
  const cfg = PROVIDERS[provider];
  if (!cfg) return res.status(404).json({ error: `unknown provider: ${provider}` });
  if (!isConfigured(provider)) {
    return res.status(503).json({
      error: `${cfg.label} OAuth is not configured. See OAUTH_SETUP.md and add credentials to .env, then restart.`,
    });
  }

  const { id: clientId } = clientCredsFor(provider);
  const nonce = crypto.randomBytes(16).toString("hex");
  const stateToken = signState({
    nonce,
    provider,
    userId: req.user?.id || null,
    intent: req.user?.id ? "link" : "signin",
  });
  res.cookie(STATE_COOKIE, stateToken, { httpOnly: true, sameSite: "lax", maxAge: STATE_MAX_AGE, path: "/", secure: IS_PROD });

  const params = new URLSearchParams({
    response_type: "code",
    redirect_uri: callbackUrl(req, provider),
    state: nonce,
    scope: cfg.scopes.join(" "),
  });
  // Provider-specific client param naming
  if (provider === "tiktok") params.set("client_key", clientId);
  else params.set("client_id", clientId);
  for (const [k, v] of Object.entries(cfg.extraAuthParams || {})) params.set(k, v);

  res.redirect(`${cfg.authUrl}?${params.toString()}`);
}

async function exchangeCode(provider, code, redirectUri) {
  const { id: clientId, secret: clientSecret } = clientCredsFor(provider);
  const cfg = PROVIDERS[provider];

  let body;
  if (provider === "tiktok") {
    body = new URLSearchParams({
      client_key: clientId,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    });
  } else {
    body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    });
  }

  const res = await fetch(cfg.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json" },
    body,
  });
  const text = await res.text();
  let payload;
  try { payload = JSON.parse(text); } catch { payload = { raw: text }; }
  if (!res.ok) {
    const err = payload.error_description || payload.error || payload.message || `token exchange failed (${res.status})`;
    throw new Error(typeof err === "string" ? err : JSON.stringify(err));
  }
  // TikTok returns { access_token, ... } at top level in v2 (used to be wrapped in `data`).
  if (provider === "tiktok" && payload.data) payload = { ...payload.data, ...payload };
  return payload;
}

async function fetchUserInfo(provider, accessToken) {
  const cfg = PROVIDERS[provider];
  const res = await fetch(cfg.userInfoUrl, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
  });
  const text = await res.text();
  let info;
  try { info = JSON.parse(text); } catch { info = { raw: text }; }
  if (!res.ok) {
    const err = info.error?.message || info.error_description || `userinfo failed (${res.status})`;
    throw new Error(err);
  }
  return cfg.parseUser(info);
}

function issueSessionCookie(res, userId) {
  const token = jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: "30d" });
  res.cookie("halo_session", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60 * 1000,
    secure: IS_PROD,
  });
}

function htmlRedirect(res, url, message) {
  res.set("Content-Type", "text/html; charset=utf-8").send(`<!doctype html>
<html><body style="font-family:system-ui;padding:32px;color:#222">
<p>${message}</p>
<script>window.location.replace(${JSON.stringify(url)});</script>
</body></html>`);
}

export async function callbackOAuth(req, res) {
  const provider = req.params.provider;
  const cfg = PROVIDERS[provider];
  if (!cfg) return res.status(404).send("unknown provider");

  const stateToken = req.cookies?.[STATE_COOKIE];
  res.clearCookie(STATE_COOKIE, { path: "/" });
  const state = verifyState(stateToken);
  if (!state || state.provider !== provider || state.nonce !== req.query.state) {
    return res.status(400).send("invalid OAuth state");
  }
  if (req.query.error) {
    return htmlRedirect(res, "/app#signin", `${cfg.label} sign-in cancelled: ${req.query.error_description || req.query.error}`);
  }
  const code = req.query.code;
  if (!code) return res.status(400).send("missing code");

  let token;
  try {
    token = await exchangeCode(provider, code, callbackUrl(req, provider));
  } catch (e) {
    return res.status(502).send(`Token exchange with ${cfg.label} failed: ${e.message}`);
  }

  const accessToken = token.access_token;
  if (!accessToken) return res.status(502).send(`${cfg.label} did not return an access token`);

  let userInfo;
  try {
    userInfo = await fetchUserInfo(provider, accessToken);
  } catch (e) {
    return res.status(502).send(`Couldn't fetch your ${cfg.label} profile: ${e.message}`);
  }
  if (!userInfo.sub) {
    return res.status(502).send(`${cfg.label} returned a profile without an ID — can't link.`);
  }

  // Tokens are encrypted at rest; everything else stays queryable plaintext.
  const connection = encryptConnection({
    sub: userInfo.sub,
    name: userInfo.name || null,
    email: userInfo.email || null,
    avatar: userInfo.avatar || null,
    accessToken,
    refreshToken: token.refresh_token || null,
    expiresAt: token.expires_in ? Date.now() + Number(token.expires_in) * 1000 : null,
    scope: token.scope || null,
    connectedAt: new Date().toISOString(),
  });

  // Linking flow: user already signed in.
  if (state.userId) {
    const existing = await findUserByConnection(provider, userInfo.sub);
    if (existing && existing.id !== state.userId) {
      return htmlRedirect(res, "/app#dashboard", `That ${cfg.label} account is already linked to another Halo account.`);
    }
    const updated = await updateUser(state.userId, {
      connections: { ...(existing?.connections || {}), [provider]: connection },
    });
    issueSessionCookie(res, updated.id);
    return htmlRedirect(res, "/app#dashboard", `Linked ${cfg.label} ✓`);
  }

  // Sign-in flow: only Google supports this.
  if (!cfg.canSignIn) {
    return htmlRedirect(res, "/app#signin", `Please sign in to Halo first, then link ${cfg.label} from Settings.`);
  }

  // Find by provider sub first, then by email.
  let user = await findUserByConnection(provider, userInfo.sub);
  if (!user && userInfo.email) {
    const byEmail = await findUserByEmail(userInfo.email);
    if (byEmail) {
      user = await updateUser(byEmail.id, {
        connections: { ...(byEmail.connections || {}), [provider]: connection },
      });
    }
  }
  if (!user) {
    // Create a fresh account using the OAuth profile.
    user = {
      id: crypto.randomUUID(),
      email: userInfo.email || `${userInfo.sub}@${provider}.local`,
      password_hash: null, // OAuth-only account
      name: userInfo.name || cfg.label + " user",
      handle: "",
      creatorType: null,
      niche: null,
      vibe: "sassy",
      theme: "sunrise",
      platforms: [],
      goal: null,
      voiceSample: "",
      created_at: new Date().toISOString(),
      connections: { [provider]: connection },
    };
    try { await createUser(user); }
    catch (e) {
      if (e.code === "EMAIL_TAKEN") {
        return htmlRedirect(res, "/app#signin", `An account already exists for ${userInfo.email}. Sign in with your password first, then link ${cfg.label} from Settings.`);
      }
      throw e;
    }
  } else {
    // Refresh stored connection.
    user = await updateUser(user.id, {
      connections: { ...(user.connections || {}), [provider]: connection },
    });
  }

  issueSessionCookie(res, user.id);
  return htmlRedirect(res, "/app#dashboard", `Welcome in via ${cfg.label} ✓`);
}

export async function disconnectProvider(req, res) {
  const provider = req.params.provider;
  if (!PROVIDERS[provider]) return res.status(404).json({ error: "unknown provider" });
  const conns = { ...(req.user.connections || {}) };
  delete conns[provider];
  await updateUser(req.user.id, { connections: conns });
  res.json({ ok: true });
}
