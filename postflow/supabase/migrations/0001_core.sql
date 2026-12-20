-- PostFlow core schema. Single owner now; workspace_id on every table keeps multi-user possible later.
create extension if not exists pgcrypto;

-- Owner id lives in DB config so RLS does not depend on app code:  alter database postgres set app.owner_id = '<uuid>';
create or replace function is_owner() returns boolean language sql stable as $$
  select auth.uid() is not null and auth.uid()::text = current_setting('app.owner_id', true)
$$;

create table workspaces (id uuid primary key default gen_random_uuid(), owner_id uuid not null, name text not null,
  timezone text not null default 'UTC', automation_mode text not null default 'semi' check (automation_mode in ('manual','semi','full')),
  emergency_stop boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table brand_profiles (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references workspaces on delete cascade,
  name text not null, voice jsonb not null default '{}', created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table social_accounts (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references workspaces on delete cascade,
  brand_profile_id uuid references brand_profiles on delete set null,
  platform text not null check (platform in ('instagram','tiktok','youtube','x')),
  remote_id text not null, username text, display_name text, avatar_url text,
  status text not null default 'connected' check (status in ('connected','needs_reauth','disconnected')),
  last_synced_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (workspace_id, platform, remote_id));

-- Secrets isolated: RLS enabled with NO policies => only the service role (server/worker) can read.
create table social_authorizations (account_id uuid primary key references social_accounts on delete cascade,
  access_token_enc text not null, refresh_token_enc text, expires_at timestamptz, scopes text[] not null default '{}',
  updated_at timestamptz not null default now());

create table posts (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references workspaces on delete cascade,
  version int not null default 1, status text not null default 'draft'
    check (status in ('draft','pending_approval','scheduled','publishing','published','partially_published','failed','canceled')),
  scheduled_at timestamptz, deleted_at timestamptz, content jsonb not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index posts_due_idx on posts (scheduled_at) where status = 'scheduled' and deleted_at is null;

create table post_destinations (id uuid primary key default gen_random_uuid(), post_id uuid not null references posts on delete cascade,
  account_id uuid not null references social_accounts on delete restrict, variation jsonb not null default '{}',
  unique (post_id, account_id));

create table publishing_jobs (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references workspaces on delete cascade,
  post_id uuid not null references posts on delete cascade, post_version int not null,
  account_id uuid not null references social_accounts on delete restrict,
  idempotency_key text not null unique,            -- duplicate publication prevention
  status text not null default 'queued' check (status in ('queued','locked','publishing','published','failed','needs_reconcile','dead','canceled')),
  run_at timestamptz not null, attempts int not null default 0, locked_by text, locked_until timestamptz,
  remote_id text, last_error text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index jobs_due_idx on publishing_jobs (run_at) where status in ('queued','needs_reconcile');

create table publishing_attempts (id uuid primary key default gen_random_uuid(), job_id uuid not null references publishing_jobs on delete cascade,
  started_at timestamptz not null default now(), outcome text not null, error_code text, error_message text);

create table media_assets (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references workspaces on delete cascade,
  storage_key text not null, kind text not null check (kind in ('image','video')), mime text not null, bytes bigint not null,
  width int, height int, duration_sec numeric, content_hash text, deleted_at timestamptz, created_at timestamptz not null default now(),
  unique (workspace_id, content_hash));

create table ai_usage (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references workspaces on delete cascade,
  provider text not null, model text not null, input_tokens int not null, output_tokens int not null, cost_usd numeric(10,4) not null,
  created_at timestamptz not null default now());

create table activity_logs (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references workspaces on delete cascade,
  action text not null, detail jsonb not null default '{}', created_at timestamptz not null default now());

-- RLS: owner only on every table; authorizations get none (service role only).
do $$ declare t text; begin
  foreach t in array array['workspaces','brand_profiles','social_accounts','posts','post_destinations','publishing_jobs','publishing_attempts','media_assets','ai_usage','activity_logs'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy owner_all on %I for all using (is_owner()) with check (is_owner())', t);
  end loop;
end $$;
alter table social_authorizations enable row level security;
