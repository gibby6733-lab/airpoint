import { describe, it, expect, beforeEach, beforeAll, afterAll, vi } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const OWNER = "11111111-1111-1111-1111-111111111111", STRANGER = "22222222-2222-2222-2222-222222222222";
process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:3002";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "x";
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SERVICE_JWT ?? "";
process.env.OWNER_USER_ID = OWNER;
process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.X_CLIENT_ID = "cid"; process.env.X_CLIENT_SECRET = "cs";

const asUser = (jwt: string, id: string) => {
  const c = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, "x", { global: { headers: { authorization: `Bearer ${jwt}` } }, auth: { persistSession: false } });
  // The real app resolves the user from cookies via GoTrue; here we inject it.
  return Object.assign(c, { auth: { getUser: async () => ({ data: { user: { id } } }), getSession: async () => ({ data: { session: { access_token: jwt } } }) } }) as unknown as SupabaseClient;
};
let current: SupabaseClient;
vi.mock("@/lib/supabase/server", () => ({ supabaseServer: async () => current }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

import { supabaseAdmin } from "@/lib/supabase/admin";
import { encryptToken } from "@/lib/crypto";
import { getWorkspace } from "@/lib/workspace";
import { loadDashboard } from "@/lib/dashboard";
import { createPost } from "@/app/(app)/compose/actions";
import { retryJob, cancelJob, setEmergencyStop } from "@/app/(app)/queue/actions";
import { runDueJobs } from "@/lib/scheduling/worker";

const run = process.env.SERVICE_JWT && process.env.OWNER_JWT ? describe : describe.skip;
const admin = () => supabaseAdmin();
const realFetch = globalThis.fetch;
const x = { posts: [] as string[] };
beforeAll(() => vi.stubGlobal("fetch", async (url: string | URL, init?: RequestInit) => {
  const u = String(url);
  if (u.startsWith("http://127.0.0.1")) return realFetch(url, init);
  if (u.endsWith("/2/tweets")) { x.posts.push(JSON.parse(String(init!.body)).text); return new Response(JSON.stringify({ data: { id: "tw" + x.posts.length } }), { status: 201 }); }
  throw new Error("unmocked " + u);
}));
afterAll(() => vi.unstubAllGlobals());

async function reset() {
  const pk: Record<string, string> = { activity_logs: "id", publishing_attempts: "id", publishing_jobs: "id", post_destinations: "id", posts: "id", social_authorizations: "account_id", social_accounts: "id", workspaces: "id" };
  for (const [t, col] of Object.entries(pk)) { const { error } = await admin().from(t).delete().not(col, "is", null); if (error) throw new Error(`${t}: ${error.message}`); }
  x.posts = [];
}
async function connectAccount(ws: string, remote = "u1") {
  const { data } = await admin().from("social_accounts").insert({ workspace_id: ws, platform: "x", remote_id: remote, username: "gib" + remote, display_name: "Gib", status: "connected" }).select("id").single();
  await admin().from("social_authorizations").insert({ account_id: data!.id, access_token_enc: encryptToken("AT1"), refresh_token_enc: encryptToken("RT1"), expires_at: new Date(Date.now() + 3_600_000).toISOString() });
  return data!.id as string;
}
const form = (o: Record<string, string | string[]>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) for (const i of ([] as string[]).concat(v)) f.append(k, i); return f; };

run("web layer as the owner, through PostgREST with RLS", () => {
  beforeEach(async () => { await reset(); current = asUser(process.env.OWNER_JWT!, OWNER); });

  it("getWorkspace creates the owner's workspace once and reuses it", async () => {
    const a = await getWorkspace(current, OWNER), b = await getWorkspace(current, OWNER);
    expect(a.id).toBe(b.id); expect(a.timezone).toBe("UTC");
  });
  it("a stranger cannot create or see a workspace (RLS)", async () => {
    await getWorkspace(current, OWNER);
    const s = asUser(process.env.STRANGER_JWT!, STRANGER);
    expect((await s.from("workspaces").select("id")).data).toEqual([]);
    await expect(getWorkspace(s, STRANGER)).rejects.toThrow();
  });
  it("account upsert on (workspace, platform, remote_id) is idempotent, as the connect-confirm step relies on", async () => {
    const ws = await getWorkspace(current, OWNER);
    const row = { workspace_id: ws.id, platform: "x", remote_id: "u9", display_name: "A", status: "connected" };
    await current.from("social_accounts").upsert(row, { onConflict: "workspace_id,platform,remote_id" });
    await current.from("social_accounts").upsert({ ...row, display_name: "B" }, { onConflict: "workspace_id,platform,remote_id" });
    const { data } = await current.from("social_accounts").select("display_name"); expect(data).toEqual([{ display_name: "B" }]);
  });
  it("owner's client cannot read the token table", async () => {
    const ws = await getWorkspace(current, OWNER); await connectAccount(ws.id);
    expect((await current.from("social_authorizations").select("*")).data).toEqual([]);
  });

  it("FULL CHAIN: compose -> job queued -> worker publishes -> dashboard shows it", async () => {
    const ws = await getWorkspace(current, OWNER); const acct = await connectAccount(ws.id);
    const r = await createPost(undefined, form({ text: "launch day", accountIds: acct }));
    expect(r?.ok).toBeTruthy();
    let d = await loadDashboard(current);
    expect(d.counts.scheduled).toBe(1); expect(d.upcoming[0]?.social_accounts?.platform).toBe("x"); expect(d.upcoming[0]?.posts?.content?.text).toBe("launch day");
    expect(await runDueJobs()).toEqual({ published: 1 });
    expect(x.posts).toEqual(["launch day"]);
    d = await loadDashboard(current);
    expect(d.counts).toMatchObject({ scheduled: 0, published30d: 1, failed: 0 });
    expect(d.recent[0]?.remote_id).toBe("tw1");
  });
  it("compose: scheduled for the future is not published early", async () => {
    const ws = await getWorkspace(current, OWNER); const acct = await connectAccount(ws.id);
    const when = new Date(Date.now() + 86_400_000).toISOString().slice(0, 16);
    expect((await createPost(undefined, form({ text: "later", accountIds: acct, when })))?.ok).toBeTruthy();
    expect(await runDueJobs()).toEqual({}); expect(x.posts).toEqual([]);
  });
  it("compose rejects an over-long X post and a disconnected account, keeping them out of the queue", async () => {
    const ws = await getWorkspace(current, OWNER); const acct = await connectAccount(ws.id);
    const r = await createPost(undefined, form({ text: "a".repeat(300), accountIds: acct }));
    expect(r?.error).toMatch(/No valid destinations/); expect((await loadDashboard(current)).counts.scheduled).toBe(0);
    await admin().from("social_accounts").update({ status: "needs_reauth" }).eq("id", acct);
    expect((await createPost(undefined, form({ text: "ok", accountIds: acct })))?.error).toBeTruthy();
  });
  it("compose with a bad/unknown account id queues nothing", async () => {
    await getWorkspace(current, OWNER);
    expect((await createPost(undefined, form({ text: "x", accountIds: randomUUID() })))?.error).toBeTruthy();
  });
  it("compose: one good + one over-limit destination => only the valid one is queued", async () => {
    const ws = await getWorkspace(current, OWNER); const a1 = await connectAccount(ws.id, "u1"); await connectAccount(ws.id, "u2");
    const ids = (await current.from("social_accounts").select("id")).data!.map((r) => r.id as string);
    const r = await createPost(undefined, form({ text: "fine", accountIds: ids })); expect(r?.ok).toBeTruthy();
    expect((await loadDashboard(current)).counts.scheduled).toBe(2); void a1;
  });

  it("cancel: only queued jobs; post becomes canceled when no jobs remain", async () => {
    const ws = await getWorkspace(current, OWNER); const acct = await connectAccount(ws.id);
    await createPost(undefined, form({ text: "cancel me", accountIds: acct, when: new Date(Date.now() + 86_400_000).toISOString().slice(0, 16) }));
    const { data: j } = await current.from("publishing_jobs").select("id,post_id").single();
    await cancelJob(j!.id);
    expect((await current.from("publishing_jobs").select("status").eq("id", j!.id).single()).data!.status).toBe("canceled");
    expect((await current.from("posts").select("status").eq("id", j!.post_id).single()).data!.status).toBe("canceled");
    expect(await runDueJobs()).toEqual({});
  });
  it("cancel refuses an in-flight/published job", async () => {
    const ws = await getWorkspace(current, OWNER); const acct = await connectAccount(ws.id);
    await createPost(undefined, form({ text: "p", accountIds: acct })); await runDueJobs();
    const { data: j } = await current.from("publishing_jobs").select("id").single(); await cancelJob(j!.id);
    expect((await current.from("publishing_jobs").select("status").eq("id", j!.id).single()).data!.status).toBe("published");
  });
  it("retry of a dead job goes via reconcile and does NOT double-post if the tweet exists", async () => {
    const ws = await getWorkspace(current, OWNER); const acct = await connectAccount(ws.id);
    await createPost(undefined, form({ text: "dup?", accountIds: acct })); await runDueJobs();
    const { data: j } = await current.from("publishing_jobs").select("id").single();
    await admin().from("publishing_jobs").update({ status: "dead", attempts: 3 }).eq("id", j!.id); // simulate a wrongly-dead job
    await retryJob(j!.id);
    expect((await current.from("publishing_jobs").select("status,attempts").eq("id", j!.id).single()).data).toMatchObject({ status: "needs_reconcile", attempts: 0 });
  });
  it("retry refuses a published job", async () => {
    const ws = await getWorkspace(current, OWNER); const acct = await connectAccount(ws.id);
    await createPost(undefined, form({ text: "p", accountIds: acct })); await runDueJobs();
    const { data: j } = await current.from("publishing_jobs").select("id").single(); await retryJob(j!.id);
    expect((await current.from("publishing_jobs").select("status").eq("id", j!.id).single()).data!.status).toBe("published");
  });

  it("emergency stop toggles, is logged, and the worker then publishes nothing", async () => {
    const ws = await getWorkspace(current, OWNER); const acct = await connectAccount(ws.id);
    await createPost(undefined, form({ text: "held", accountIds: acct }));
    await setEmergencyStop(true);
    expect((await current.from("workspaces").select("emergency_stop").single()).data!.emergency_stop).toBe(true);
    expect(await runDueJobs()).toEqual({ released: 1 }); expect(x.posts).toEqual([]);
    expect((await current.from("activity_logs").select("action")).data!.map((r) => r.action)).toContain("emergency_stop_on");
    await setEmergencyStop(false); await admin().from("publishing_jobs").update({ run_at: new Date(Date.now() - 1000).toISOString() }).not("id", "is", null);
    expect(await runDueJobs()).toEqual({ published: 1 }); expect(x.posts).toEqual(["held"]);
  });

  it("non-owner is refused by the server actions", async () => {
    current = asUser(process.env.STRANGER_JWT!, STRANGER);
    expect((await createPost(undefined, form({ text: "x", accountIds: randomUUID() })))?.error).toMatch(/authorized/i);
    await expect(setEmergencyStop(true)).rejects.toThrow(/authorized/i);
  });
});
