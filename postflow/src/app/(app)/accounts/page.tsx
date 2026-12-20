export const dynamic = "force-dynamic";
import { supabaseServer } from "@/lib/supabase/server";
import { EmptyState } from "@/components/EmptyState";
import { adapters } from "@/lib/platforms/registry";

const YT_MSG: Record<string, string> = { connected: "Channel connected.", denied: "Google authorization was denied.", invalid: "Connection attempt expired or was invalid. Try again.", error: "Connection failed. Check server logs.", nochannel: "That Google account has no YouTube channel.", norefresh: "Google did not grant offline access. Remove PostFlow at myaccount.google.com/permissions and try again." };
const MSG: Record<string, string> = { connected: "X account connected.", denied: "Authorization was denied.", invalid: "Connection attempt expired or was invalid. Try again.", error: "Connection failed. Check server logs." };

export default async function Accounts({ searchParams }: { searchParams: Promise<{ x?: string; yt?: string; n?: string }> }) {
  const { x, yt, n } = await searchParams;
  const sb = await supabaseServer();
  const { data } = await sb.from("social_accounts").select("id,platform,username,display_name,status,last_synced_at").order("created_at");
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-semibold tracking-tight">Connected Accounts</h1>
        <div className="flex gap-2"><a href="/api/connect/youtube/start" className="rounded-lg bg-accent hover:bg-accent-hover px-3 py-2 text-sm font-medium">Connect YouTube</a>
        <a href="/api/connect/x/start" className="rounded-lg bg-elevated hover:bg-card border border-line px-3 py-2 text-sm font-medium">Connect X</a></div></div>
      {x && <p role="status" className="text-sm text-fg2">{MSG[x] ?? ""}</p>}
      {yt && <p role="status" className="text-sm text-fg2">{yt === "connected" && n ? `${n} channel${n === "1" ? "" : "s"} connected.` : YT_MSG[yt] ?? ""}</p>}
      {data?.length ? (
        <ul className="grid gap-3 md:grid-cols-2">{data.map((a) => (
          <li key={a.id} className="rounded-2xl bg-card border border-line p-4">
            <div className="font-medium">{a.display_name} <span className="text-muted">@{a.username}</span></div>
            <div className="text-xs text-fg2 mt-1">{a.platform.toUpperCase()} · <span className={a.status === "connected" ? "text-ok" : "text-warn"}>{a.status}</span></div>
            <ul className="mt-2 text-xs text-muted space-y-0.5">{Object.entries(adapters[a.platform as "x" | "youtube"].getCapabilities()).filter(([, v]) => !v.supported).slice(0, 3).map(([k, v]) => <li key={k}>{k}: {v.reason}</li>)}</ul>
          </li>))}</ul>
      ) : <EmptyState title="No accounts connected" body="Connect your X account to start publishing." />}
    </div>
  );
}
