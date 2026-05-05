import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { authMiddleware, requireAuth, signup, signin, signout, me, patchProfile } from "./auth.js";
import { getState, setState } from "./store.js";
import { chat } from "./chat.js";
import { startOAuth, callbackOAuth, disconnectProvider, listConnectionStatus } from "./oauth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const PORT = Number(process.env.PORT || 8000);

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(authMiddleware);

app.post("/api/auth/signup", signup);
app.post("/api/auth/signin", signin);
app.post("/api/auth/signout", signout);
app.get("/api/auth/me", me);
app.patch("/api/auth/me", requireAuth, patchProfile);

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

app.post("/api/chat", chat);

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

app.listen(PORT, () => {
  console.log(`Halo server listening on http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log("[chat] ANTHROPIC_API_KEY not set — chat will return 503 until you add it to .env");
  }
});
