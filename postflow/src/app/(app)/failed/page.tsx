export const dynamic = "force-dynamic";
import { supabaseServer } from "@/lib/supabase/server";
import { isOwner } from "@/lib/auth";
import { getWorkspace } from "@/lib/workspace";
import { EmptyState } from "@/components/EmptyState";
import { JobCard, type JobView } from "@/components/JobCard";

export default async function Failed() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const ws = await getWorkspace(sb, isOwner(user?.id) ? user!.id : "");
  const { data } = await sb.from("publishing_jobs").select("id,status,run_at,attempts,last_error,remote_id,social_accounts(platform,username,display_name),posts(content)").in("status", ["dead", "failed"]).order("updated_at", { ascending: false }).limit(100);
  const jobs = (data ?? []) as unknown as JobView[];
  if (jobs.length) {
    const { data: att } = await sb.from("publishing_attempts").select("job_id,outcome,error_code,error_message,started_at").in("job_id", jobs.map((j) => j.id)).order("started_at", { ascending: false });
    for (const j of jobs) j.history = (att ?? []).filter((a) => a.job_id === j.id).slice(0, 8);
  }
  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Failed Posts</h1>
      {jobs.length === 0 ? <EmptyState title="No failed posts" body="If a post can't be delivered to an account, the exact reason shows up here. Other accounts in the same post are unaffected." />
        : <ul className="space-y-3">{jobs.map((j) => <JobCard key={j.id} job={j} zone={ws.timezone} />)}</ul>}
    </div>
  );
}
