// Real platform stats. Given a user's stored OAuth connections (see oauth.js),
// pull live follower/view counts from each connected platform's API.
//
// Reality check per platform:
//   - YouTube (via the Google connection + YouTube Data API): works immediately
//     for the user's own channel once the youtube.readonly scope is granted.
//   - Instagram (Meta Graph): needs a Business/Creator IG account linked to a
//     Facebook Page AND Meta App Review for the insight scopes.
//   - TikTok: needs the user.info.stats scope approved (sandbox-only until then).
//
// Every fetcher is defensive: it never throws out of getStats(). On missing
// scope / approval it returns status "pending"; on a real failure, "error".

import { updateUser, saveStatSnapshot, getStatHistory } from "./store.js";
import { decryptSecret, encryptConnection } from "./crypto.js";

const LABELS = { youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok" };

// ---- Google token refresh (access tokens last ~1h; we stored a refresh token) ----
// Returns a plaintext access token (decrypted from storage / freshly minted).
async function freshGoogleToken(user) {
  const conn = user.connections?.google;
  if (!conn?.accessToken) return null;
  const accessToken = decryptSecret(conn.accessToken);
  const refreshToken = conn.refreshToken ? decryptSecret(conn.refreshToken) : null;
  const notExpired = !conn.expiresAt || Date.now() < conn.expiresAt - 60_000;
  if (notExpired) return accessToken;
  if (!refreshToken) return accessToken; // can't refresh; try as-is

  const body = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body,
  });
  if (!res.ok) return accessToken; // fall back to the (likely stale) token
  const tok = await res.json().catch(() => ({}));
  if (!tok.access_token) return accessToken;

  // Re-encrypt the new token before persisting (refreshToken stays as-is).
  const updatedConn = encryptConnection({
    ...conn,
    accessToken: tok.access_token,
    expiresAt: tok.expires_in ? Date.now() + Number(tok.expires_in) * 1000 : null,
  });
  try {
    await updateUser(user.id, { connections: { ...user.connections, google: updatedConn } });
  } catch { /* best-effort persistence */ }
  return tok.access_token;
}

// ---- YouTube ----
async function youtubeStats(user) {
  const conn = user.connections?.google;
  if (!conn?.sub) return { status: "disconnected", label: LABELS.youtube };
  const token = await freshGoogleToken(user);
  if (!token) return { status: "disconnected", label: LABELS.youtube };

  const url = "https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&mine=true";
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 || res.status === 403) {
    return { status: "pending", label: LABELS.youtube,
      reason: "Reconnect Google and grant YouTube access (youtube.readonly scope)." };
  }
  if (!res.ok) {
    return { status: "error", label: LABELS.youtube,
      reason: data.error?.message || `YouTube API error (${res.status})` };
  }
  const ch = data.items?.[0];
  if (!ch) {
    return { status: "empty", label: LABELS.youtube,
      reason: "This Google account has no YouTube channel." };
  }
  const s = ch.statistics || {};
  return {
    status: "ok",
    label: LABELS.youtube,
    handle: ch.snippet?.title || null,
    followers: s.hiddenSubscriberCount ? null : Number(s.subscriberCount || 0),
    views: Number(s.viewCount || 0),
    videos: Number(s.videoCount || 0),
  };
}

// ---- Instagram (Meta Graph): page -> instagram_business_account -> stats ----
async function instagramStats(user) {
  const conn = user.connections?.instagram;
  if (!conn?.accessToken) return { status: "disconnected", label: LABELS.instagram };
  const token = decryptSecret(conn.accessToken);
  try {
    const pagesRes = await fetch(`https://graph.facebook.com/v21.0/me/accounts?fields=instagram_business_account&access_token=${encodeURIComponent(token)}`);
    const pages = await pagesRes.json().catch(() => ({}));
    if (!pagesRes.ok) {
      return { status: "pending", label: LABELS.instagram,
        reason: pages.error?.message || "Meta App Review for insight scopes is required." };
    }
    const igId = pages.data?.map(p => p.instagram_business_account?.id).find(Boolean);
    if (!igId) {
      return { status: "pending", label: LABELS.instagram,
        reason: "No Instagram Business account is linked to your Facebook Page." };
    }
    const igRes = await fetch(`https://graph.facebook.com/v21.0/${igId}?fields=username,followers_count,media_count&access_token=${encodeURIComponent(token)}`);
    const ig = await igRes.json().catch(() => ({}));
    if (!igRes.ok) {
      return { status: "pending", label: LABELS.instagram,
        reason: ig.error?.message || "Instagram insights not authorized yet." };
    }
    return {
      status: "ok",
      label: LABELS.instagram,
      handle: ig.username ? `@${ig.username}` : null,
      followers: Number(ig.followers_count || 0),
      videos: Number(ig.media_count || 0),
      views: null,
    };
  } catch (e) {
    return { status: "error", label: LABELS.instagram, reason: e.message };
  }
}

// ---- TikTok (needs user.info.stats scope) ----
async function tiktokStats(user) {
  const conn = user.connections?.tiktok;
  if (!conn?.accessToken) return { status: "disconnected", label: LABELS.tiktok };
  const token = decryptSecret(conn.accessToken);
  try {
    const res = await fetch(
      "https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,follower_count,likes_count,video_count",
      { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }
    );
    const data = await res.json().catch(() => ({}));
    const u = data.data?.user;
    if (res.status === 401 || res.status === 403 || data.error?.code === "scope_not_authorized") {
      return { status: "pending", label: LABELS.tiktok,
        reason: "TikTok user.info.stats scope not approved yet (sandbox/app review)." };
    }
    if (!res.ok || !u) {
      return { status: "error", label: LABELS.tiktok,
        reason: data.error?.message || `TikTok API error (${res.status})` };
    }
    // follower_count is only present when the stats scope is granted.
    if (u.follower_count == null) {
      return { status: "pending", label: LABELS.tiktok,
        reason: "TikTok returned profile without stats — add user.info.stats scope." };
    }
    return {
      status: "ok",
      label: LABELS.tiktok,
      handle: u.display_name || null,
      followers: Number(u.follower_count || 0),
      videos: Number(u.video_count || 0),
      views: null,
      likes: Number(u.likes_count || 0),
    };
  } catch (e) {
    return { status: "error", label: LABELS.tiktok, reason: e.message };
  }
}

// Platform APIs are slow and rate-limited, so cache per user for a few minutes
// instead of re-fetching on every dashboard mount. Per-process (same caveat as
// the rate limiter on serverless); fine for blunting redundant calls.
const STATS_TTL_MS = 10 * 60 * 1000;
const statsCache = new Map(); // userId -> { data, at }

export async function getStats(user, { force = false } = {}) {
  if (!user) return { platforms: {}, connected: [], pending: [], totals: { followers: 0, views: 0 }, fetchedAt: new Date().toISOString() };

  const cached = statsCache.get(user.id);
  if (!force && cached && Date.now() - cached.at < STATS_TTL_MS) return cached.data;

  const data = await computeStats(user);
  statsCache.set(user.id, { data, at: Date.now() });

  // Persist a daily snapshot (one row/day) so charts can show real trends.
  // Only when something actually connected, to avoid empty rows.
  if (data.connected.length) {
    const day = data.fetchedAt.slice(0, 10);
    const platforms = Object.fromEntries(
      Object.entries(data.platforms).map(([k, p]) => [k, { followers: p.followers ?? null, views: p.views ?? null, status: p.status }]),
    );
    saveStatSnapshot(user.id, day, { followers: data.totals.followers, views: data.totals.views, platforms })
      .catch(e => console.warn("[stats] snapshot failed:", e.message));
  }

  return data;
}

export async function getStatsHistory(user, limit = 90) {
  if (!user) return [];
  return getStatHistory(user.id, limit).catch(() => []);
}

async function computeStats(user) {
  const [youtube, instagram, tiktok] = await Promise.all([
    youtubeStats(user).catch(e => ({ status: "error", label: LABELS.youtube, reason: e.message })),
    instagramStats(user).catch(e => ({ status: "error", label: LABELS.instagram, reason: e.message })),
    tiktokStats(user).catch(e => ({ status: "error", label: LABELS.tiktok, reason: e.message })),
  ]);
  const platforms = { youtube, instagram, tiktok };

  const connected = [];
  const pending = [];
  let followers = 0, views = 0;
  for (const [key, p] of Object.entries(platforms)) {
    if (p.status === "ok") {
      connected.push(key);
      if (typeof p.followers === "number") followers += p.followers;
      if (typeof p.views === "number") views += p.views;
    } else if (p.status === "pending" || p.status === "empty") {
      pending.push(key);
    }
  }

  return {
    platforms,
    connected,
    pending,
    totals: { followers, views },
    fetchedAt: new Date().toISOString(),
  };
}
