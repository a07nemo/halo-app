// Baseline security headers applied to every response.
//
// CSP note: the frontend compiles JSX in the browser via @babel/standalone,
// which needs 'unsafe-eval' (and, for the inline landing-page bootstrap,
// 'unsafe-inline'). That's a known limitation of the no-build setup — once the
// app moves to a real bundler (PRD P2.9) script-src can drop both and switch to
// hashes/nonces. Everything else is locked down: same-origin by default, no
// framing, no plugins.

const IS_PROD = !!process.env.VERCEL || process.env.NODE_ENV === "production";

const CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "img-src 'self' data: https:",
  "font-src 'self' https://fonts.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  // 'unsafe-eval' + 'unsafe-inline' required by in-browser Babel (see note).
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://unpkg.com",
  "connect-src 'self'",
].join("; ");

export function securityHeaders(_req, res, next) {
  res.setHeader("Content-Security-Policy", CSP);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), browsing-topics=()");
  if (IS_PROD) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
}
