# Halo — Product Requirements Document

**Status:** Draft for review
**Author:** Engineering
**Date:** 2026-06-17
**Scope:** Improvements & changes to the existing Halo "personal-brand OS" prototype

---

## 1. Background

Halo is a web app positioned as an **AI personal-brand OS for creators**: onboarding flows, an AI coworker chat (currently OpenAI `gpt-4o-mini`), a 9-tab creator dashboard (drafts, ideas, calendar, deals, income, fans, goals, analytics, settings), OAuth connections to Google/YouTube, Instagram, and TikTok, and live follower/view stats from those platforms.

The current build is a **working prototype**, not a production app:

- Frontend is plain `.jsx` files compiled **in the browser** via `@babel/standalone` from a CDN, with React loaded as the **development** build. No bundler, no build step, no minification.
- Backend is an Express app that runs both locally (`server/index.js`) and on Vercel serverless (`api/index.js`), backed by Postgres in prod and a JSON file store in dev.
- Most dashboard data (deals, fans, income, calendar, todos) is **seeded mock data** — only follower/view counts are real (pulled from connected platforms).

This PRD catalogs the changes and improvements that would move Halo from prototype to a credible product, prioritized by impact.

---

## 2. Goals

1. **Trustworthy & secure** — protect user credentials and OAuth tokens; close abuse vectors.
2. **Real, not mocked** — the dashboard should reflect a creator's actual data, not seed fixtures.
3. **Fast & shippable** — a real build pipeline; sub-second loads instead of in-browser compilation.
4. **Reliable** — fix correctness bugs, add tests and CI, handle failure gracefully.
5. **Polished** — accessibility, error states, responsive layout.

### Non-goals (for this round)
- Native mobile apps.
- Multi-user/team workspaces or billing.
- AI features beyond the existing chat (e.g. autonomous posting).

---

## 3. Current-state findings

### 3.1 Correctness bugs (fix first — low effort, real impact)

| # | Issue | Evidence | Impact |
|---|-------|----------|--------|
| B1 | **`currency` is silently dropped in production.** Signup and profile patch accept `currency`, but the Postgres `users` table has no `currency` column, it's absent from `COLUMN_MAP`, and the `INSERT` omits it. | `server/store-pg.js:28-51, 84-97, 124-148`; `server/auth.js:98,133` | A creator sets INR/GBP, it persists locally but resets to USD on Vercel. Money is shown in the wrong currency. |
| B2 | **OAuth uses a predictable fallback secret.** `signState`/`verifyState`/`issueSessionCookie` fall back to the literal `"halo-dev-secret"` when `JWT_SECRET` is unset. | `server/oauth.js:94,97,207` | If `JWT_SECRET` is missing in prod, OAuth state and session cookies are signed with a public constant → forgeable sessions. `auth.js` randomizes instead, so the two paths disagree. |
| B3 | **`/api/chat` is unauthenticated.** No `requireAuth`; anyone can POST and burn OpenAI tokens. | `server/app.js:42`; `server/chat.js:49` | Cost-abuse / DoS vector. Even the "marketing" scope should be rate-limited and origin-checked. |
| B4 | **Stats refetched on every dashboard mount, no caching.** Three platform APIs hit on each load. | `flows/dashboard.jsx:136-143`; `server/stats.js:161` | Slow dashboards; risks platform rate limits; redundant token refreshes. |

### 3.2 Security

- **OAuth access/refresh tokens stored in plaintext** in the `connections` JSONB column (and the dev JSON file). A DB leak exposes live tokens to users' Google/Meta/TikTok accounts. → Encrypt at rest (app-level envelope encryption or a secrets store).
- **No rate limiting** on `/api/auth/*` (brute-force) or `/api/chat` (cost abuse).
- **No email verification or password reset.** Anyone can sign up with any email; there's no recovery path.
- **JWT in a long-lived (30d) cookie with no rotation/revocation.** No way to invalidate a stolen session.
- **No security headers / CSP**, though the app loads scripts from `unpkg.com` (supply-chain exposure via CDN).

### 3.3 Architecture & performance

- **In-browser Babel + React dev build**: every page load downloads `@babel/standalone` (~3 MB) and compiles all JSX client-side. This is slow, un-cacheable as compiled output, and unusable on weak devices. → Introduce a real build (Vite/esbuild), ship minified production React, code-split.
- **Global-namespace coupling**: components are attached to `window` and hooks are re-aliased per file (`uS`, `cuS`, `useStateApp`) to dodge collisions. Fragile and error-prone. → ES modules + bundler imports.
- **Whole-state last-write-wins sync**: `PUT /api/state` overwrites the entire blob, debounced 400ms. Two open tabs (or a slow request) can clobber each other. → Field-level updates or version/ETag conflict detection.
- **Serverless cold-start migrations** run via a module-level `migrated` flag and `Pool({max:5})`; under load this can exhaust connections. → Move migrations to a deploy step; use a serverless-friendly pooler.

### 3.4 Product / data integrity

- **The core value prop is mocked.** Deals, fans, income, calendar, and todos are seed fixtures (`seedStore`). Only follower/view counts are real. A "personal-brand OS" needs real, editable, persisted data for each of these domains.
- **Hardcoded FX rates** (`FX_PER_USD`) will drift and silently misreport income. → Live FX feed with a cached daily rate, or store amounts in home currency.
- **No analytics history** — stats are point-in-time; there's no trend data, so charts can't show real growth over time. → Snapshot stats on a schedule.

### 3.5 Quality & operations

- **No tests and no CI.** Nothing guards against regressions like B1.
- **Sparse error surfacing**: failed state syncs and stats fetches fail silently (`.catch(() => {})`), so users don't know when data didn't save.
- **Accessibility gaps**: icon-only buttons lack `aria-label`s; decorative SVGs aren't hidden; no focus management in modals.
- **Two near-duplicate landing files** (`Halo.html`, `Halo App.html`) and several large CSS files (`styles.css` 1327 lines, `app-flows.css` 1301 lines) with likely overlap.

---

## 4. Proposed work (prioritized)

> **Status (branch `p0-security-fixes`):** P0–P3 implemented. Items 1–14 done and
> committed; item 15 investigated and intentionally not actioned (see below).
> Remaining judgment calls are captured in §6.

### P0 — Correctness & security (this sprint)
1. **Fix currency persistence (B1)** — add `currency` to the Postgres schema, `COLUMN_MAP`, and `INSERT`; backfill existing rows to `USD`.
2. **Require `JWT_SECRET`; remove the `"halo-dev-secret"` fallback (B2)** — fail fast at boot if unset in prod; share one secret source between `auth.js` and `oauth.js`.
3. **Authenticate & rate-limit `/api/chat` (B3)** — require a session for the dashboard scope; rate-limit the marketing scope by IP and check `Origin`.
4. **Encrypt OAuth tokens at rest** — envelope-encrypt the `connections` token fields with a server-held key.
5. **Add rate limiting to `/api/auth/*`.**

### P1 — Make the data real
6. **Replace seed fixtures with persisted, editable domain data** for deals, income, ideas, calendar, todos, and fans (CRUD endpoints + tables).
7. **Cache platform stats** server-side (e.g. 5–15 min TTL) and snapshot daily for trends (B4).
8. **Live FX rates** with a cached daily rate; store the rate used per deal for auditability.

### P2 — Build & performance
9. **Introduce a build pipeline** (Vite) — ES-module imports, production React, minification, code-splitting; drop in-browser Babel and `window`-globals.
10. **Add security headers / CSP**; self-host or pin/SRI the remaining third-party scripts.

### P3 — Quality, ops & polish
11. **Tests + CI** — unit tests for auth/store/stats, an integration test for signup→state round-trip, GitHub Actions to run them. Add a regression test for B1.
12. **Surface sync/stats errors** in the UI (toast on failed save; "couldn't refresh stats" state).
13. **Email verification + password reset.**
14. **Accessibility pass** — aria labels, modal focus traps, keyboard nav.
15. ~~**CSS consolidation** and dedup of the two landing HTML files.~~ **Investigated — not actionable.** `Halo.html` (landing) and `Halo App.html` (app) are distinct entry points, not duplicates. `styles.css` (landing/base, loaded by both) and `app-flows.css` (app-only, loaded second by the app) share only 2 of 154 selectors (`.cal-day`, `.todo-row`), and those are intentionally re-styled per context via load order. Merging would force the landing page to download ~1300 lines of unused app CSS — a regression, not a cleanup. No change made.

---

## 5. Suggested sequencing

```
Sprint 1 (P0):  B1 currency fix · JWT_SECRET hardening · chat auth+ratelimit · token encryption
Sprint 2 (P1):  real domain CRUD (deals/income first) · stats caching+snapshots · live FX
Sprint 3 (P2):  Vite build migration · CSP/headers
Sprint 4 (P3):  tests+CI · error surfacing · auth recovery · a11y · CSS cleanup
```

## 6. Open questions

1. Is the OpenAI chat backend final, or should it move back to / support Claude (the original commit used Anthropic)? This affects the system-prompt/voice work.
2. Which dashboard domains must be **real** for launch vs. acceptable as guided/empty states (e.g. is a real "deals CRM" in scope, or just income tracking)?
3. Target platforms for launch — is full Instagram/TikTok approval (Meta App Review, TikTok stats scope) on the critical path, or is YouTube-only acceptable for v1?
4. Single-user only, or is shared/agency access expected soon (affects the data model now)?
