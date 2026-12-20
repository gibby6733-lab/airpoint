#!/usr/bin/env bash
# Prepares the local integration environment (see README.md here). Requires postgres 16 server binaries and a PostgREST binary.
# Usage: PGBIN=/usr/lib/postgresql/16/bin PGRST=/path/to/postgrest tests/integration/setup.sh   (run as root; uses user 'postgres')
set -euo pipefail
S=${S:-/var/tmp/pgtest}; PGBIN=${PGBIN:-/usr/lib/postgresql/16/bin}; PGRST=${PGRST:?path to postgrest binary}
OWNER=11111111-1111-1111-1111-111111111111; SECRET=test-jwt-secret-test-jwt-secret-1234567890
rm -rf "$S"; mkdir -p "$S"; chown postgres "$S"
su postgres -c "$PGBIN/initdb -D $S/data -A trust >/dev/null && $PGBIN/pg_ctl -D $S/data -o '-p 54329 -k $S -c listen_addresses=' -l $S/log start -w"
P="psql -h $S -p 54329 -U postgres -d postgres -v ON_ERROR_STOP=1 -q"
$P <<SQL
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
-- Same definition Supabase ships (reads either the legacy claim setting or the JSON claims PostgREST sets).
create function auth.uid() returns uuid language sql stable as \$\$ select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid \$\$;
grant usage on schema auth to anon, authenticated, service_role, public; grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
alter database postgres set app.owner_id = '$OWNER';
SQL
for f in "$(dirname "$0")"/../../supabase/migrations/*.sql; do $P -f "$f"; done
cat > "$S/pgrst.conf" <<CONF
db-uri = "postgres://postgres@%2Fvar%2Ftmp%2Fpgtest:54329/postgres"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "$SECRET"
server-host = "127.0.0.1"
server-port = 3001
CONF
("$PGRST" "$S/pgrst.conf" >"$S/pgrst.log" 2>&1 &)
node "$(dirname "$0")/shim.mjs" 3002 3001 &
sign() { node -e 'const c=require("crypto"),b=o=>Buffer.from(JSON.stringify(o)).toString("base64url");const h=b({alg:"HS256",typ:"JWT"}),y=b(JSON.parse(process.argv[2])),s=c.createHmac("sha256",process.argv[1]).update(h+"."+y).digest("base64url");console.log(h+"."+y+"."+s)' "$SECRET" "$1"; }
echo "export SERVICE_JWT=$(sign '{"role":"service_role"}')"
echo "export OWNER_JWT=$(sign "{\"role\":\"authenticated\",\"sub\":\"$OWNER\"}")"
echo "export STRANGER_JWT=$(sign '{"role":"authenticated","sub":"22222222-2222-2222-2222-222222222222"}')"
