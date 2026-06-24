// Express app — exported as the default for both local dev (server/index.js)
// and Vercel serverless (api/[[...path]].js). Does NOT call listen().

import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { authMiddleware, requireAuth, signup, signin, signout, me, patchProfile,
  requestPasswordReset, resetForm, resetPassword, requestEmailVerify, verifyEmail } from "./auth.js";
import { getState, setState } from "./store.js";
import { chat } from "./chat.js";
import { startOAuth, callbackOAuth, disconnectProvider, listConnectionStatus } from "./oauth.js";
import { getStats, getStatsHistory } from "./stats.js";
import { getRates } from "./fx.js";
import { rateLimit, clientIp } from "./ratelimit.js";
import { securityHeaders } from "./security.js";

// Authenticated callers are limited per-user; anonymous callers per-IP.
const userOrIp = (req) => (req.user ? `user:${req.user.id}` : clientIp(req));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

const app = express();
// Trust Vercel's proxy so req.protocol/req.secure reflect the user's connection.
app.set("trust proxy", true);
app.use(securityHeaders);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(authMiddleware);

// Throttle credential endpoints to blunt brute-force / signup-spam.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  key: clientIp,
  message: "too many attempts — wait a few minutes and try again.",
});

app.post("/api/auth/signup", authLimiter, signup);
app.post("/api/auth/signin", authLimiter, signin);
app.post("/api/auth/signout", signout);
app.get("/api/auth/me", me);
app.patch("/api/auth/me", requireAuth, patchProfile);

// Password reset + email verification.
app.post("/api/auth/request-password-reset", authLimiter, requestPasswordReset);
app.get("/api/auth/reset", resetForm);
app.post("/api/auth/reset-password", authLimiter, resetPassword);
app.post("/api/auth/verify-email/request", requireAuth, authLimiter, requestEmailVerify);
app.get("/api/auth/verify-email", verifyEmail);

app.get("/api/state", requireAuth, async (req, res) => {
  const state = await getState(req.user.id);
  res.json({ state });
});
app.put("/api/state", requireAuth, async (req, res) => {
  const { state } = req.body || {};
  if (!state || typeof state !== "object") return res.status(400).json({ error: "state is required" });
  await setState(req.user.id, state);
  res.json({ ok: true });
});

// Chat hits a paid LLM API, so cap it: per-user when signed in, per-IP for the
// public landing-page widget.
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  key: userOrIp,
  message: "you're sending messages too fast — give me a sec.",
});

app.post("/api/chat", chatLimiter, chat);

app.get("/api/stats", requireAuth, async (req, res) => {
  try {
    // ?refresh=1 bypasses the per-user cache (e.g. a manual "refresh" button).
    res.json({ stats: await getStats(req.user, { force: req.query.refresh === "1" }) });
  } catch (e) {
    console.error("[stats]", e);
    res.status(502).json({ error: "couldn't fetch platform stats" });
  }
});

app.get("/api/stats/history", requireAuth, async (req, res) => {
  try {
    const limit = Math.min(365, Math.max(1, Number(req.query.limit) || 90));
    res.json({ history: await getStatsHistory(req.user, limit) });
  } catch (e) {
    console.error("[stats/history]", e);
    res.status(502).json({ error: "couldn't fetch stats history" });
  }
});

app.get("/api/fx", async (_req, res) => {
  const { rates, fetchedAt, source } = await getRates();
  // Cache at the edge/browser for an hour; the server cache backs it for a day.
  res.set("Cache-Control", "public, max-age=3600");
  res.json({ base: "USD", rates, fetchedAt, source });
});

app.get("/api/oauth/status", (req, res) => res.json({ connections: listConnectionStatus(req.user) }));
app.get("/api/oauth/:provider/start", startOAuth);
app.get("/api/oauth/:provider/callback", callbackOAuth);
app.post("/api/oauth/:provider/disconnect", requireAuth, disconnectProvider);

app.use(express.static(ROOT, { index: false, extensions: ["html"] }));

app.get("/", (_req, res) => res.sendFile(path.join(ROOT, "Halo.html")));
app.get("/app", (_req, res) => res.sendFile(path.join(ROOT, "Halo App.html")));

app.use((err, _req, res, _next) => {
  console.error("[server]", err);
  res.status(500).json({ error: "server error" });
});

export default app;
