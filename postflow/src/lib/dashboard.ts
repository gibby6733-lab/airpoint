import type { SupabaseClient } from "@supabase/supabase-js";

export interface DashJob {
  id: string; status: string; run_at: string; remote_id: string | null; last_error?: string | null;
  social_accounts: { platform: string; username: string | null; display_name: string | null } | null;
  posts: { content: { text?: string } | null } | null;
}
export interface DashAccount { id: string; platform: string; username: string | null; display_name: string | null; status: string }
export interface Dashboard {
  counts: { scheduled: number; published30d: number; failed: number; attention: number };
  upcoming: DashJob[]; recent: DashJob[]; accounts: DashAccount[];
}
const SEL = "id,status,run_at,remote_id,social_accounts(platform,username,display_name),posts(content)";

/** All numbers come straight from the database via the owner's RLS-scoped client. No placeholders. */
export async function loadDashboard(sb: SupabaseClient, now = new Date()): Promise<Dashboard> {
  const since = new Date(now.getTime() - 30 * 86_400_000).toISOString();
  const count = async (build: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const { count: c, error } = await build(sb.from("publishing_jobs").select("id", { count: "exact", head: true }));
    if (error) throw new Error("dashboard count failed");
    return c ?? 0;
  };
  const [scheduled, published30d, failed, attention, upcoming, recent, accounts] = await Promise.all([
    count((q) => q.eq("status", "queued")),
    count((q) => q.eq("status", "published").gte("updated_at", since)),
    count((q) => q.in("status", ["dead", "failed"])),
    count((q) => q.eq("status", "needs_reconcile")),
    sb.from("publishing_jobs").select(SEL).eq("status", "queued").order("run_at").limit(5),
    sb.from("publishing_jobs").select(SEL).eq("status", "published").order("updated_at", { ascending: false }).limit(5),
    sb.from("social_accounts").select("id,platform,username,display_name,status").order("created_at"),
  ]);
  return {
    counts: { scheduled, published30d, failed, attention },
    upcoming: (upcoming.data ?? []) as unknown as DashJob[], recent: (recent.data ?? []) as unknown as DashJob[], accounts: (accounts.data ?? []) as DashAccount[],
  };
}
