# OAuth setup — step-by-step

Halo supports three providers right now: Google, Instagram (via Meta), and TikTok.
Each requires you to register a developer app and paste the resulting credentials
into `.env`. Restart the server after editing `.env`.

The OAuth callback URL for **all** providers, in local dev, is:

```
http://localhost:8000/api/oauth/<provider>/callback
```

so for example: `http://localhost:8000/api/oauth/google/callback`.

If you change `OAUTH_BASE_URL` in `.env`, use that base instead.

---

## 1. Google — easiest, works for sign-in

**What you get:** Sign in / sign up with Google, plus stored access token you can
use for additional Google scopes later (YouTube, Drive, etc.).

**Steps:**

1. Go to https://console.cloud.google.com/ and create a project (or pick existing).
2. APIs & Services → OAuth consent screen
   - User type: **External** (unless you have Workspace).
   - App name: `Halo` (or whatever).
   - User support email: your email.
   - Developer contact email: your email.
   - Scopes: leave default (`openid email profile`).
   - Test users: add your own Google email — only listed users can sign in until
     you click "Publish app".
3. APIs & Services → Credentials → **+ Create credentials → OAuth client ID**
   - Application type: **Web application**.
   - Authorized redirect URI: `http://localhost:8000/api/oauth/google/callback`.
4. Copy the Client ID and Client Secret into `.env`:

   ```
   GOOGLE_CLIENT_ID=...apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=GOCSPX-...
   ```
5. Restart the server.

You should now see "Continue with Google" work on the sign-in / sign-up pages.

---

## 2. Instagram — gated by Meta app review

**What you get:** Right now, just the OAuth dance + a stored access token. The
useful scopes (post insights, content publishing, comments, mentions) all
require Meta to approve your app via App Review.

**Prerequisites:**

- A Facebook account.
- An Instagram **Business** or **Creator** account (a personal account cannot
  use the Graph API).
- The Instagram account linked to a Facebook Page you administer.

**Steps:**

1. Go to https://developers.facebook.com/ and create an app (type: **Business**).
2. Add the **Facebook Login for Business** product.
3. Settings → Basic → copy **App ID** and **App Secret** into `.env`:

   ```
   INSTAGRAM_CLIENT_ID=<App ID>
   INSTAGRAM_CLIENT_SECRET=<App Secret>
   ```
4. Facebook Login for Business → Settings:
   - Valid OAuth Redirect URIs:
     `http://localhost:8000/api/oauth/instagram/callback`
   - Make sure **Client OAuth Login** is on.
5. (Optional, for richer scopes) Add the **Instagram Graph API** product. Submit
   your app for App Review with the scopes you want
   (`instagram_business_basic`, `instagram_business_content_publish`, etc.).
   Approval can take days to weeks.
6. Restart the server.

**Caveats:**

- Until App Review approves richer scopes, Halo can prove you have an Instagram
  Business account but can't list your posts or publish content. The "Connected"
  badge will work; downstream features won't.
- App testers (added in App Roles) can use unapproved scopes — fine for solo dev.

---

## 3. TikTok — Login Kit + scoped product approvals

**What you get:** Login + basic profile (open_id, display_name, avatar). Stats,
video list, and posting all require additional product approvals.

**Steps:**

1. Go to https://developers.tiktok.com/, create an account, then **Manage apps → Connect an app**.
2. Add the **Login Kit** product.
3. Configure:
   - Redirect URL: `http://localhost:8000/api/oauth/tiktok/callback`
   - Scopes: at minimum `user.info.basic`.
4. Copy **Client Key** and **Client Secret** into `.env`:

   ```
   TIKTOK_CLIENT_KEY=...
   TIKTOK_CLIENT_SECRET=...
   ```
5. Restart the server.

**For richer scopes** (`user.info.stats`, `video.list`, `video.publish`) add the
relevant product (Display API, Content Posting API) and submit for review. While
your app is in **Sandbox** mode, only listed test accounts can authorize.

---

## Troubleshooting

- **"OAuth is not configured"** — the relevant `.env` variable is blank.
  Restart after editing.
- **"redirect_uri_mismatch"** — the redirect URL you registered with the
  provider doesn't match what the server sends. Check `OAUTH_BASE_URL` and the
  provider's allowed redirect list.
- **Sessions wiped on restart** — make sure `JWT_SECRET` is set in `.env`.
  Without it, every restart generates a new secret and invalidates all cookies.
- **Logs:** the server prints OAuth errors to stdout. Check the terminal where
  you ran `npm start`.
