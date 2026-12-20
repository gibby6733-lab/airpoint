-- Atomically claim due jobs. SKIP LOCKED => concurrent workers never take the same job.
-- A job whose lease expired while 'publishing' may have reached the platform, so it goes to
-- needs_reconcile (check remote state) and is NEVER blindly re-published.
create or replace function claim_due_jobs(worker text, lim int, lease_seconds int default 120)
returns setof publishing_jobs language plpgsql security definer as $$
begin
  update publishing_jobs set status = 'needs_reconcile', locked_by = null, locked_until = null, updated_at = now()
   where status in ('locked','publishing') and locked_until < now();
  return query
  update publishing_jobs j set status = case when j.status = 'needs_reconcile' then 'needs_reconcile' else 'locked' end,
         locked_by = worker, locked_until = now() + make_interval(secs => lease_seconds), updated_at = now()
   where j.id in (select id from publishing_jobs where status in ('queued','needs_reconcile') and run_at <= now() and locked_by is null
                  order by run_at limit lim for update skip locked)
  returning j.*;
end $$;
revoke all on function claim_due_jobs from public, anon, authenticated;
