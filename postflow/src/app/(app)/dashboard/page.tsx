export const dynamic = "force-dynamic";
import Link from "next/link";
import { DateTime } from "luxon";
import { supabaseServer } from "@/lib/supabase/server";
import { isOwner } from "@/lib/auth";
import { getWorkspace } from "@/lib/workspace";
import { greeting } from "@/lib/scheduling/time";
import { loadDashboard, type DashJob } from "@/lib/dashboard";
import { postUrl } from "@/lib/platforms/urls";
import { EmptyState } from "@/components/EmptyState";

function Stat({ label, value, href, tone, note }: { label: string; value?: number; href?: string; tone?: string; note?: string }) {
  const body = (
    <div className="rounded-2xl bg-card border border-line p-4 h-full transition hover:border-accent/50">
      <div className="text-xs text-muted">{label}</div>
      {value === undefined ? <div className="mt-2 text-sm text-fg2">Not available yet</div> : <div className={`mt-2 text-2xl font-semibold ${tone ?? ""}`}>{value}</div>}
      {note && <div className="mt-1 text-[11px] text-muted">{note}</div>}
    </div>);
  return href ? <Link href={href}>{body}</Link> : body;
}
const who = (j: DashJob) => `${(j.social_accounts?.platform ?? "?").toUpperCase()} ${j.social_accounts?.username ? "@" + j.social_accounts.username : ""}`;
const snippet = (j: DashJob) => (j.posts?.content?.text ?? "").slice(0, 90) || "(no text)";

export default async function Dashboard() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const ws = await getWorkspace(sb, isOwner(user?.id) ? user!.id : "");
  const d = await loadDashboard(sb);
  const fmt = (iso: string) => DateTime.fromISO(iso, { zone: ws.timezone }).toFormat("LLL d, h:mm a ZZZZ");
  const reauth = d.accounts.filter((a) => a.status !== "connected");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{greeting(new Date(), ws.timezone, "Gibson")}</h1>

      {ws.emergency_stop && <Link href="/queue" role="alert" className="block rounded-xl border border-bad/40 bg-bad/10 p-3 text-sm text-bad">Emergency stop is ON. Publishing is paused for every account. Manage it in the queue.</Link>}
      {d.counts.failed > 0 && <Link href="/failed" role="alert" className="block rounded-xl border border-bad/40 bg-bad/10 p-3 text-sm text-bad">{d.counts.failed} post{d.counts.failed === 1 ? "" : "s"} failed to publish. Review and retry.</Link>}
      {d.counts.attention > 0 && <Link href="/queue" className="block rounded-xl border border-warn/40 bg-warn/10 p-3 text-sm text-warn">{d.counts.attention} post{d.counts.attention === 1 ? " is" : "s are"} being verified with the platform. PostFlow won&apos;t re-publish until it knows.</Link>}
      {reauth.length > 0 && <Link href="/accounts" className="block rounded-xl border border-warn/40 bg-warn/10 p-3 text-sm text-warn">{reauth.length} account{reauth.length === 1 ? " needs" : "s need"} reconnecting: {reauth.map((a) => a.display_name ?? a.username).join(", ")}.</Link>}

      <section aria-label="Publishing" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Scheduled deliveries" value={d.counts.scheduled} href="/queue" note="one per account" />
        <Stat label="Published (30 days)" value={d.counts.published30d} />
        <Stat label="Failed" value={d.counts.failed} href="/failed" tone={d.counts.failed ? "text-bad" : undefined} />
        <Stat label="Pending approvals" note="Approval queue is not built yet" />
      </section>
      <section aria-label="Analytics" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {["Followers", "Views", "Impressions", "Engagement rate"].map((l) => <Stat key={l} label={l} note="Analytics sync is not built yet" />)}
      </section>

      {d.accounts.length === 0 ? (
        <EmptyState title="No accounts connected yet" body="Connect Instagram, TikTok, YouTube or X to start publishing. PostFlow never shows placeholder numbers." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl bg-card border border-line p-4 space-y-2">
            <h2 className="text-sm font-medium">Upcoming</h2>
            {d.upcoming.length === 0 ? <p className="text-sm text-muted">Nothing scheduled. <Link href="/compose" className="text-accent-hover">Create a post</Link></p> :
              <ul className="space-y-2">{d.upcoming.map((j) => (<li key={j.id} className="text-sm"><div className="text-xs text-fg2">{fmt(j.run_at)} · {who(j)}</div><div className="truncate">{snippet(j)}</div></li>))}</ul>}
          </section>
          <section className="rounded-2xl bg-card border border-line p-4 space-y-2">
            <h2 className="text-sm font-medium">Recently published</h2>
            {d.recent.length === 0 ? <p className="text-sm text-muted">Nothing published yet.</p> :
              <ul className="space-y-2">{d.recent.map((j) => { const u = postUrl(j.social_accounts?.platform ?? "", j.remote_id); return (
                <li key={j.id} className="text-sm"><div className="text-xs text-fg2">{who(j)}{u && <> · <a href={u} target="_blank" rel="noopener noreferrer" className="text-accent-hover">View post</a></>}</div><div className="truncate">{snippet(j)}</div></li>); })}</ul>}
          </section>
          <section className="rounded-2xl bg-card border border-line p-4 space-y-2 lg:col-span-2">
            <h2 className="text-sm font-medium">Connected accounts</h2>
            <ul className="flex flex-wrap gap-2">{d.accounts.map((a) => (
              <li key={a.id} className="rounded-lg bg-elevated px-3 py-1.5 text-xs">{a.platform.toUpperCase()} · {a.username ? "@" + a.username : a.display_name} · <span className={a.status === "connected" ? "text-ok" : "text-warn"}>{a.status}</span></li>))}</ul>
          </section>
        </div>
      )}
    </div>
  );
}
