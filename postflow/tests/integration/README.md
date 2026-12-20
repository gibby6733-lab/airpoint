# Integration tests
Run the real worker code against a real Postgres (migrations applied) through PostgREST, with a mock X API.
Needs: Postgres with `supabase/migrations/*` applied and roles anon/authenticated/service_role, PostgREST on :3001
(jwt-secret = $PGRST_JWT_SECRET), `node tests/integration/shim.mjs` on :3002, and `SERVICE_JWT` = a service_role JWT.
`npm run test:int`. Skipped automatically if SERVICE_JWT is unset.

Quick start: `PGRST=/path/to/postgrest tests/integration/setup.sh` prints the three `export` lines; eval them, then `npm run test:int`.
What this does NOT cover: Supabase Auth (GoTrue) sessions/MFA, real provider OAuth, the real X API, or Vercel cron.
