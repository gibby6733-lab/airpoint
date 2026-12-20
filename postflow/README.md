# PostFlow

Private, owner-only social media manager (Instagram, TikTok, YouTube, X). Lives in `postflow/` inside the AirPoint repo; it is a separate app.

## Setup
1. `cp .env.example .env.local` and fill it in.
2. Create a Supabase project. Disable public sign-ups (Auth > Providers > Email). Create your owner user in the dashboard and copy its UUID to `OWNER_USER_ID`.
3. Run `supabase/migrations/0001_core.sql`, then `alter database postgres set app.owner_id = '<owner uuid>';`
4. `npm i && npm run dev`

## Status (honest)
Built and tested: owner-only auth (middleware + login), app shell (sidebar, mobile nav, PWA manifest), RLS schema, platform adapter contract with capability detection and validation, scheduling core (per-account jobs, idempotency, stale-job guards, retry/reconcile rules, DST-safe time), AES-GCM token encryption. `npm test` runs 16 tests.

Not built yet: no platform can actually publish (adapters have no `publishPost`, so nothing is faked), OAuth connect flows, composer, calendar, queue worker (Trigger.dev), media library/FFmpeg, AI Studio, bulk scheduling, analytics sync, inbox, automations, notifications, real icons/offline drafts. Section pages are empty-state placeholders.
