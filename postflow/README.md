# PostFlow

Private, owner-only social media manager (Instagram, TikTok, YouTube, X). Lives in `postflow/` inside the AirPoint repo; it is a separate app.

## Setup
1. `cp .env.example .env.local` and fill it in.
2. Create a Supabase project. Disable public sign-ups (Auth > Providers > Email). Create your owner user in the dashboard and copy its UUID to `OWNER_USER_ID`.
3. Run `supabase/migrations/0001_core.sql`, then `alter database postgres set app.owner_id = '<owner uuid>';`
4. `npm i && npm run dev`

## X setup
1. In the X developer portal create an app with OAuth 2.0 (confidential client). Callback URL: `$APP_URL/api/connect/x/callback`. Scopes used: tweet.read tweet.write users.read offline.access.
2. Set `X_CLIENT_ID`, `X_CLIENT_SECRET`, `APP_URL`, `TOKEN_ENCRYPTION_KEY`, `CRON_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`.
3. Run migrations 0001 and 0002. Deploy; `vercel.json` calls `/api/jobs/run` every minute (needs `Authorization: Bearer $CRON_SECRET`; Vercel injects it for crons when `CRON_SECRET` is set).
4. Accounts > Connect X, then Create Post.
5. **Verify `src/lib/platforms/x/config.ts` endpoints and your X API access tier/pricing against current official docs.** They were written from memory; I could not reach X docs from the build sandbox.

## Connecting accounts (all platforms)
One shared flow for YouTube, Instagram, TikTok and X: Connect > provider sign-in/consent > confirm which account(s) > connected. Routes: `/api/connect/[platform]/start|callback`, picker at `/accounts/connect/[platform]`. Each provider is defined in `src/lib/connect/providers.ts`.
- Instagram: Meta app with *Instagram API with Instagram Login*; Business/Creator accounts only. Needs `META_APP_ID/SECRET`. Long-lived tokens (~60 days) refresh themselves; no refresh token is stored.
- TikTok: `TIKTOK_CLIENT_KEY/SECRET`. Unaudited TikTok apps can typically only post privately. Verify in TikTok docs.
- Instagram/TikTok endpoints are written from memory and untested against the live APIs. Verify them. Connect only: Instagram/TikTok publishing is not built.

## YouTube connect (sign in with Google)
Flow: Connect YouTube > Google account/brand-account picker + consent > Select Channels > connected. Tokens wait in a short-lived encrypted cookie until you confirm the channels.
1. Google Cloud: enable YouTube Data API v3 and YouTube Analytics API; create an OAuth client (type Web) with redirect URI `$APP_URL/api/connect/youtube/callback`; set `GOOGLE_CLIENT_ID/SECRET`.
2. **Testing-mode apps get refresh tokens that expire after 7 days.** Publish the consent screen (In production) to avoid weekly reconnects; sensitive scopes may need Google verification.
3. **Videos uploaded through an unaudited API project are locked private by YouTube.** Uploading publicly needs YouTube's API compliance audit. Verify current policy in Google's docs.
4. Connect only: YouTube publishing and analytics sync are not built yet.

## Status (honest)
X text posts: connect (OAuth2 PKCE, state check, encrypted tokens, rotating refresh), publish via scheduled worker, reconcile of ambiguous failures. NOT yet exercised against the live X API. X media/threads are disabled.

Earlier foundation status:
Built and tested: owner-only auth (middleware + login), app shell (sidebar, mobile nav, PWA manifest), RLS schema, platform adapter contract with capability detection and validation, scheduling core (per-account jobs, idempotency, stale-job guards, retry/reconcile rules, DST-safe time), AES-GCM token encryption. `npm test` runs 16 tests.

Not built yet: no platform can actually publish (adapters have no `publishPost`, so nothing is faked), OAuth connect flows, composer, calendar, queue worker (Trigger.dev), media library/FFmpeg, AI Studio, bulk scheduling, analytics sync, inbox, automations, notifications, real icons/offline drafts. Section pages are empty-state placeholders.
