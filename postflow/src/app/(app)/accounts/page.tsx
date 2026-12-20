export const dynamic = "force-dynamic";
import { supabaseServer } from "@/lib/supabase/server";
import { EmptyState } from "@/components/EmptyState";
import { adapters } from "@/lib/platforms/registry";
import { CONNECT_PLATFORMS, isConnectPlatform } from "@/lib/connect/pending";
import { providers } from "@/lib/connect/providers";

const MSG: Record<string, string> = {
  denied: "Authorization was denied.", invalid: "Connection attempt expired or was invalid. Try again.", error: "Connection failed. Check server logs.",
  notconfigured: "This platform's app credentials are not configured on the server (see .env.example).",
  nochannel: "That Google account has no YouTube channel.", norefresh: "Google did not grant offline access. Remove PostFlow at myaccount.google.com/permissions and try again.",
};

export default async function Accounts({ searchParams }: { searchParams: Promise<{ p?: string; s?: string; n?: string }> }) {
  const { p, s, n } = await searchParams;
  const sb = await supabaseServer();
  const { data } = await sb.from("social_accounts").select("id,platform,username,display_name,status,last_synced_at").order("created_at");
  const note = !p || !s || !isConnectPlatform(p) ? null : s === "connected" ? `${providers[p].label}: ${n ?? 1} account${n === "1" || !n ? "" : "s"} connected.` : (MSG[s] ?? null);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-semibold tracking-tight">Connected Accounts</h1>
        <div className="flex flex-wrap gap-2">{CONNECT_PLATFORMS.map((pl) => (
          <a key={pl} href={`/api/connect/${pl}/start`} className="rounded-lg bg-elevated hover:bg-card border border-line px-3 py-2 text-sm font-medium">Connect {providers[pl].label}</a>))}</div></div>
      {note && <p role="status" className="text-sm text-fg2">{note}</p>}
      {data?.length ? (
        <ul className="grid gap-3 md:grid-cols-2">{data.map((a) => (
          <li key={a.id} className="rounded-2xl bg-card border border-line p-4">
            <div className="font-medium">{a.display_name} {a.username && <span className="text-muted">@{a.username}</span>}</div>
            <div className="text-xs text-fg2 mt-1">{a.platform.toUpperCase()} · <span className={a.status === "connected" ? "text-ok" : "text-warn"}>{a.status}</span></div>
            <ul className="mt-2 text-xs text-muted space-y-0.5">{Object.entries(adapters[a.platform as keyof typeof adapters].getCapabilities()).filter(([, v]) => !v.supported).slice(0, 3).map(([k, v]) => <li key={k}>{k}: {v.reason}</li>)}</ul>
          </li>))}</ul>
      ) : <EmptyState title="No accounts connected" body="Connect an account above to get started." />}
    </div>
  );
}
