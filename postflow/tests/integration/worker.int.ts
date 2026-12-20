import { describe, it, expect, beforeEach, beforeAll, afterAll, vi } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";

process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:3002";
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SERVICE_JWT ?? "";
process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.X_CLIENT_ID = "cid"; process.env.X_CLIENT_SECRET = "csecret";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { encryptToken, decryptToken } from "@/lib/crypto";
import { runDueJobs } from "@/lib/scheduling/worker";

const run = process.env.SERVICE_JWT ? describe : describe.skip;
const db = () => supabaseAdmin();
const realFetch = globalThis.fetch;

// ---- mock X ----
type Reply = { status: number; post?: boolean }; // post: tweet actually created even if status is an error
const x = { posts: [] as { token: string; text: string }[], refreshes: 0, tweets: [] as { id: string; text: string }[], replies: [] as Reply[], reconcileLookups: 0 };
beforeAll(() => {
  vi.stubGlobal("fetch", async (url: string | URL, init?: RequestInit) => {
    const u = String(url);
    if (u.startsWith("http://127.0.0.1")) return realFetch(url, init);
    if (u.includes("/oauth2/token")) { x.refreshes++; return new Response(JSON.stringify({ access_token: "AT2", refresh_token: "RT2", expires_in: 7200 }), { status: 200 }); }
    if (u.endsWith("/2/tweets") && init?.method === "POST") {
      const text = JSON.parse(String(init.body)).text, token = String((init.headers as Record<string, string>).authorization).replace("Bearer ", "");
      x.posts.push({ token, text });
      const r = x.replies.shift() ?? { status: 201, post: true };
      if (r.status === 201 || r.post) x.tweets.push({ id: `t${x.tweets.length + 1}`, text });
      return r.status === 201 ? new Response(JSON.stringify({ data: { id: `t${x.tweets.length}` } }), { status: 201 }) : new Response("err", { status: r.status });
    }
    if (u.includes("/tweets?max_results")) { x.reconcileLookups++; return new Response(JSON.stringify({ data: x.tweets }), { status: 200 }); }
    throw new Error(`unmocked fetch ${u}`);
  });
});
afterAll(() => vi.unstubAllGlobals());

async function reset() {
  const d = db();
  const pk: Record<string, string> = { publishing_attempts: "id", publishing_jobs: "id", post_destinations: "id", posts: "id", social_authorizations: "account_id", social_accounts: "id", workspaces: "id" };
  for (const [t, col] of Object.entries(pk)) { const { error } = await d.from(t).delete().not(col, "is", null); if (error) throw new Error(`reset ${t}: ${error.message}`); }
  Object.assign(x, { posts: [], refreshes: 0, tweets: [], replies: [], reconcileLookups: 0 });
}
async function seed(o: { platform?: string; text?: string; accessExpired?: boolean; emergency?: boolean; postVersion?: number; jobVersion?: number; extraAccount?: boolean } = {}) {
  const d = db(), ws = randomUUID();
  await d.from("workspaces").insert({ id: ws, owner_id: randomUUID(), name: "t", emergency_stop: !!o.emergency });
  const post = randomUUID();
  await d.from("posts").insert({ id: post, workspace_id: ws, status: "scheduled", version: o.postVersion ?? 1, content: { text: o.text ?? "hello world" } });
  const accts: string[] = [];
  for (const n of o.extraAccount ? [1, 2] : [1]) {
    const acct = randomUUID(); accts.push(acct);
    await d.from("social_accounts").insert({ id: acct, workspace_id: ws, platform: o.platform ?? "x", remote_id: `u${n}`, username: `user${n}` });
    await d.from("social_authorizations").insert({ account_id: acct, access_token_enc: encryptToken("AT1"), refresh_token_enc: encryptToken("RT1"), expires_at: new Date(Date.now() + (o.accessExpired ? -1000 : 3_600_000)).toISOString() });
    await d.from("post_destinations").insert({ post_id: post, account_id: acct, variation: { text: o.text ?? "hello world" } });
    await d.from("publishing_jobs").insert({ workspace_id: ws, post_id: post, post_version: o.jobVersion ?? 1, account_id: acct, idempotency_key: `${post}:${o.jobVersion ?? 1}:${acct}`, run_at: new Date(Date.now() - 60_000).toISOString() });
  }
  return { ws, post, accts };
}
const jobs = async (post: string) => (await db().from("publishing_jobs").select("*").eq("post_id", post).order("created_at")).data!;
const postRow = async (id: string) => (await db().from("posts").select("status").eq("id", id).single()).data!;
const attempts = async (jobId: string) => (await db().from("publishing_attempts").select("outcome").eq("job_id", jobId)).data!.map((a) => a.outcome);
const makeDue = async (post: string) => { await db().from("publishing_jobs").update({ run_at: new Date(Date.now() - 1000).toISOString() }).eq("post_id", post); };

run("worker against real Postgres + mock X", () => {
  beforeEach(reset);

  it("publishes a due job, records attempt, rolls the post up to published", async () => {
    const { post } = await seed();
    expect(await runDueJobs()).toEqual({ published: 1 });
    const [j] = await jobs(post);
    expect(j).toMatchObject({ status: "published", remote_id: "t1", locked_by: null });
    expect(await attempts(j!.id)).toEqual(["published"]);
    expect((await postRow(post)).status).toBe("published");
    expect(x.posts).toEqual([{ token: "AT1", text: "hello world" }]);
  });

  it("does not run twice: a second run finds nothing and X is not called again", async () => {
    await seed(); await runDueJobs(); expect(await runDueJobs()).toEqual({}); expect(x.posts).toHaveLength(1);
  });

  it("refreshes an expired access token, persists the ROTATED refresh token, posts with the new token", async () => {
    const { accts } = await seed({ accessExpired: true });
    await runDueJobs();
    expect(x.refreshes).toBe(1); expect(x.posts[0]!.token).toBe("AT2");
    const { data } = await db().from("social_authorizations").select("*").eq("account_id", accts[0]!).single();
    expect(decryptToken(data!.access_token_enc)).toBe("AT2"); expect(decryptToken(data!.refresh_token_enc)).toBe("RT2");
    expect(new Date(data!.expires_at).getTime()).toBeGreaterThan(Date.now());
  });

  it("401 triggers one refresh + retry, then publishes", async () => {
    await seed(); x.replies = [{ status: 401 }];
    expect(await runDueJobs()).toEqual({ published: 1 });
    expect(x.posts.map((p) => p.token)).toEqual(["AT1", "AT2"]); expect(x.refreshes).toBe(1);
  });

  it("503 is AMBIGUOUS: goes to needs_reconcile and is not re-posted; reconcile finds it and marks published", async () => {
    const { post } = await seed(); x.replies = [{ status: 503, post: true }]; // X created the tweet but replied 503
    expect(await runDueJobs()).toEqual({ needs_reconcile: 1 });
    expect((await jobs(post))[0]!.status).toBe("needs_reconcile");
    await makeDue(post);
    expect(await runDueJobs()).toEqual({ published: 1 });
    expect(x.posts).toHaveLength(1);            // NEVER posted twice
    expect((await jobs(post))[0]).toMatchObject({ status: "published", remote_id: "t1" });
  });

  it("503 where the tweet really was NOT created: reconcile confirms absence, then publishes once", async () => {
    const { post } = await seed(); x.replies = [{ status: 503 }];
    await runDueJobs(); await makeDue(post);
    expect(await runDueJobs()).toEqual({ published: 1 });
    expect(x.posts).toHaveLength(2); expect(x.tweets).toHaveLength(1);
  });

  it("429 is retried later with backoff, not immediately", async () => {
    const { post } = await seed(); x.replies = [{ status: 429 }];
    expect(await runDueJobs()).toEqual({ queued: 1 });
    const j = (await jobs(post))[0]!; expect(j.status).toBe("queued"); expect(new Date(j.run_at).getTime()).toBeGreaterThan(Date.now() + 20_000);
    expect(await runDueJobs()).toEqual({}); // not due yet
  });

  it("permanent 403 dead-letters one account while the other still publishes => partially_published", async () => {
    const { post } = await seed({ extraAccount: true }); x.replies = [{ status: 403 }];
    await runDueJobs();
    const st = (await jobs(post)).map((j) => j.status).sort();
    expect(st).toEqual(["dead", "published"]);
    expect((await postRow(post)).status).toBe("partially_published");
  });

  it("a post edited after scheduling (version bumped) is NOT published", async () => {
    const { post } = await seed({ postVersion: 2, jobVersion: 1 });
    expect(await runDueJobs()).toEqual({ canceled: 1 }); expect(x.posts).toHaveLength(0);
    expect((await jobs(post))[0]!.status).toBe("canceled");
  });

  it("a soft-deleted post is NOT published", async () => {
    const { post } = await seed(); await db().from("posts").update({ deleted_at: new Date().toISOString() }).eq("id", post);
    expect(await runDueJobs()).toEqual({ canceled: 1 }); expect(x.posts).toHaveLength(0);
  });

  it("emergency stop: nothing is posted and the job stays queued for later", async () => {
    const { post } = await seed({ emergency: true });
    expect(await runDueJobs()).toEqual({ released: 1 }); expect(x.posts).toHaveLength(0);
    const j = (await jobs(post))[0]!; expect(j.status).toBe("queued"); expect(j.locked_by).toBeNull();
  });

  it("a non-X job is never sent through the X API", async () => {
    const { post } = await seed({ platform: "youtube" });
    await runDueJobs(); expect(x.posts).toHaveLength(0);
    expect((await jobs(post))[0]!.status).toBe("dead");
  });

  it("empty post text fails permanently without calling X", async () => {
    const { post } = await seed({ text: "   " }); await runDueJobs();
    expect(x.posts).toHaveLength(0); expect((await jobs(post))[0]!.status).toBe("dead");
  });
});
