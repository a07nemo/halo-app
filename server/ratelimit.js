// Lightweight in-memory rate limiter.
//
// Best-effort: state lives in the process, so on serverless it only limits
// within a single warm instance (each cold start / parallel instance has its
// own counters). That's enough to blunt brute-force and runaway cost abuse;
// for hard, global guarantees move this to Redis or a Postgres counter.

const buckets = new Map(); // key -> { count, resetAt }
let lastPrune = 0;

function prune(now) {
  // Opportunistic cleanup so the Map can't grow without bound.
  if (now - lastPrune < 60_000 && buckets.size < 10_000) return;
  lastPrune = now;
  for (const [k, b] of buckets) if (now >= b.resetAt) buckets.delete(k);
}

// trust proxy is enabled on the app, so req.ip reflects the real client.
export function clientIp(req) {
  return req.ip || req.socket?.remoteAddress || "unknown";
}

// rateLimit({ windowMs, max, key, message }) -> express middleware.
// `key(req)` returns the bucket identity (e.g. IP, or `user:<id>`).
export function rateLimit({ windowMs, max, key = clientIp, message }) {
  return function rateLimitMiddleware(req, res, next) {
    const now = Date.now();
    prune(now);
    const id = `${req.path}|${key(req)}`;
    let b = buckets.get(id);
    if (!b || now >= b.resetAt) {
      b = { count: 0, resetAt: now + windowMs };
      buckets.set(id, b);
    }
    b.count++;
    if (b.count > max) {
      const retryAfter = Math.ceil((b.resetAt - now) / 1000);
      res.set("Retry-After", String(retryAfter));
      return res.status(429).json({ error: message || "too many requests — slow down and try again shortly." });
    }
    next();
  };
}
