import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "../supabase/admin";
import { decryptToken, encryptToken } from "../crypto";
import { refreshTokens } from "../platforms/x/oauth";
import { createTweet, findRecentTweet } from "../platforms/x/api";
import { runJob, type JobRow, type RunnerDeps } from "./runner";
import { rollupStatus } from "./engine";

const REFRESH_SKEW_MS = 60_000;

async function xToken(job: JobRow, force = false) {
  const sb = supabaseAdmin();
  const { data: auth } = await sb.from("social_authorizations").select("*").eq("account_id", job.account_id).single();
  if (!auth) throw new Error("No authorization for account");
  const expired = !auth.expires_at || new Date(auth.expires_at).getTime() - Date.now() < REFRESH_SKEW_MS;
  if (!force && !expired) return decryptToken(auth.access_token_enc);
  if (!auth.refresh_token_enc) { await sb.from("social_accounts").update({ status: "needs_reauth" }).eq("id", job.account_id); throw new Error("Reauthorization required"); }
  const t = await refreshTokens(fetch, { clientId: process.env.X_CLIENT_ID!, clientSecret: process.env.X_CLIENT_SECRET! }, decryptToken(auth.refresh_token_enc));
  // Refresh tokens rotate: persist the new pair immediately.
  await sb.from("social_authorizations").update({ access_token_enc: encryptToken(t.accessToken), refresh_token_enc: t.refreshToken ? encryptToken(t.refreshToken) : auth.refresh_token_enc, expires_at: t.expiresAt.toISOString(), updated_at: new Date().toISOString() }).eq("account_id", job.account_id);
  return t.accessToken;
}

async function textFor(job: JobRow): Promise<string> {
  const sb = supabaseAdmin();
  const { data: dest } = await sb.from("post_destinations").select("variation").eq("post_id", job.post_id).eq("account_id", job.account_id).single();
  const { data: post } = await sb.from("posts").select("content").eq("id", job.post_id).single();
  return ((dest?.variation as { text?: string })?.text ?? (post?.content as { text?: string })?.text ?? "").trim();
}

const deps: RunnerDeps = {
  now: () => new Date(),
  async loadState(job) {
    const sb = supabaseAdmin();
    const { data: p } = await sb.from("posts").select("version,deleted_at,status,workspace_id").eq("id", job.post_id).single();
    const { data: ws } = await sb.from("workspaces").select("emergency_stop").eq("id", p?.workspace_id).single();
    const { data: done } = await sb.from("publishing_jobs").select("idempotency_key").eq("idempotency_key", job.idempotency_key).eq("status", "published");
    return { postVersion: p?.version ?? -1, postDeleted: !p || !!p.deleted_at, postCanceled: p?.status === "canceled", alreadyPublishedKeys: new Set((done ?? []).map((r) => r.idempotency_key)), emergencyStop: !!ws?.emergency_stop };
  },
  async publish(job) {
    // Only X has a wired publish path. Never send another platform's job through X credentials.
    if (job.platform !== "x") return { status: "failed", retryable: false, code: "unsupported_platform", message: `Publishing to ${job.platform ?? "this platform"} is not available yet.` };
    const text = await textFor(job);
    if (!text) return { status: "failed", retryable: false, code: "empty", message: "Post has no text." };
    let r = await createTweet(fetch, await xToken(job), text);
    if (r.status === "unauthorized") r = await createTweet(fetch, await xToken(job, true), text); // 401 = not processed, safe to retry once
    if (r.status === "unauthorized") return { status: "failed", retryable: false, code: "unauthorized", message: "X rejected the credentials. Reconnect the account." };
    return r;
  },
  async reconcile(job) {
    if (job.platform !== "x") throw new Error("Reconcile not available for this platform"); // stay in needs_reconcile, never publish
    const sb = supabaseAdmin();
    const { data: acct } = await sb.from("social_accounts").select("remote_id").eq("id", job.account_id).single();
    const { data: row } = await sb.from("publishing_jobs").select("created_at").eq("id", job.id).single();
    if (!acct || !row) throw new Error("missing account/job");
    return findRecentTweet(fetch, await xToken(job), acct.remote_id, await textFor(job), new Date(row.created_at));
  },
  async save(job, u) {
    const sb = supabaseAdmin();
    await sb.from("publishing_jobs").update({ status: u.status, attempts: job.attempts + (u.attempt && u.attempt.outcome !== "paused" ? 1 : 0), ...(u.runAt ? { run_at: u.runAt.toISOString() } : {}), remote_id: u.remoteId ?? null, last_error: u.error ?? null, locked_by: null, locked_until: null, updated_at: new Date().toISOString() }).eq("id", job.id);
    if (u.attempt) await sb.from("publishing_attempts").insert({ job_id: job.id, outcome: u.attempt.outcome, error_code: u.attempt.code ?? null, error_message: u.attempt.message ?? null });
    // Roll up post status from all of its jobs.
    const { data: all } = await sb.from("publishing_jobs").select("status").eq("post_id", job.post_id);
    const map = (s: string) => (s === "published" ? "published" : s === "failed" || s === "dead" || s === "canceled" ? "failed" : "queued") as "published" | "failed" | "queued";
    const roll = rollupStatus((all ?? []).map((r) => map(r.status)));
    await sb.from("posts").update({ status: roll, updated_at: new Date().toISOString() }).eq("id", job.post_id).neq("status", "canceled");
  },
};

export async function runDueJobs(limit = 10) {
  const worker = randomUUID();
  const { data: jobs, error } = await supabaseAdmin().rpc("claim_due_jobs", { worker, lim: limit });
  if (error) throw new Error("claim failed");
  const results: Record<string, number> = {};
  const claimed = (jobs ?? []) as JobRow[];
  const { data: accts } = claimed.length ? await supabaseAdmin().from("social_accounts").select("id,platform").in("id", claimed.map((j) => j.account_id)) : { data: [] };
  const platformOf = new Map((accts ?? []).map((a) => [a.id as string, a.platform as string]));
  for (const j of claimed) {
    const s = await runJob({ ...j, platform: platformOf.get(j.account_id) }, deps).catch(async () => { await deps.save(j, { status: "needs_reconcile", error: "worker error", runAt: new Date(Date.now() + 60_000), attempt: { outcome: "worker_error" } }); return "needs_reconcile" as const; });
    results[s] = (results[s] ?? 0) + 1;
  }
  return results;
}
