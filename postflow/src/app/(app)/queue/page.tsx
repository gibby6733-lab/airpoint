export const dynamic = "force-dynamic";
import { supabaseServer } from "@/lib/supabase/server";
import { isOwner } from "@/lib/auth";
import { getWorkspace } from "@/lib/workspace";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmButton } from "@/components/ConfirmButton";
import { JobCard, type JobView } from "@/components/JobCard";
import { setEmergencyStop } from "./actions";

const SELECT = "id,status,run_at,attempts,last_error,remote_id,social_accounts(platform,username,display_name),posts(content)";

export default async function Queue() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const ws = await getWorkspace(sb, isOwner(user?.id) ? user!.id : "");
  const { data } = await sb.from("publishing_jobs").select(SELECT).in("status", ["queued", "locked", "publishing", "needs_reconcile"]).order("run_at").limit(200);
  const jobs = (data ?? []) as unknown as JobView[];
  const group = (f: (s: string) => boolean) => jobs.filter((j) => f(j.status));
  const sections = [
    { title: "Needs attention", note: "PostFlow could not confirm whether these went live and will not re-publish until it checks.", items: group((s) => s === "needs_reconcile") },
    { title: "In progress", items: group((s) => s === "locked" || s === "publishing") },
    { title: "Upcoming", items: group((s) => s === "queued") },
  ];
  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Publishing Queue</h1>
        {ws.emergency_stop
          ? <ConfirmButton action={setEmergencyStop.bind(null, false)} message="Resume publishing?" className="rounded-lg bg-ok/20 text-ok px-3 py-2 text-sm font-medium">Resume publishing</ConfirmButton>
          : <ConfirmButton action={setEmergencyStop.bind(null, true)} message="Emergency stop: nothing will publish until you resume. Jobs stay queued. Continue?" className="rounded-lg bg-bad/20 text-bad px-3 py-2 text-sm font-medium">Emergency stop</ConfirmButton>}
      </div>
      {ws.emergency_stop && <p role="alert" className="rounded-xl border border-bad/40 bg-bad/10 p-3 text-sm text-bad">Emergency stop is ON. Publishing is paused for every account.</p>}
      {jobs.length === 0 ? <EmptyState title="Queue is empty" body="Scheduled and queued posts appear here. Create one from Create Post." /> :
        sections.filter((s) => s.items.length).map((s) => (
          <section key={s.title} className="space-y-2">
            <h2 className="text-sm font-medium text-fg2">{s.title} <span className="text-muted">({s.items.length})</span></h2>
            {s.note && <p className="text-xs text-muted">{s.note}</p>}
            <ul className="space-y-3">{s.items.map((j) => <JobCard key={j.id} job={j} zone={ws.timezone} />)}</ul>
          </section>))}
    </div>
  );
}
