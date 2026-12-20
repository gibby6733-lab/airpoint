"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { isOwner } from "@/lib/auth";
import { getWorkspace } from "@/lib/workspace";
import { planJobs } from "@/lib/scheduling/engine";
import { localToUtc } from "@/lib/scheduling/time";

const schema = z.object({ text: z.string().trim().min(1).max(1000), accountIds: z.array(z.string().uuid()).min(1), when: z.string().optional() });
export type ComposeState = { ok?: string; error?: string; rejected?: string[] } | undefined;

export async function createPost(_: ComposeState, form: FormData): Promise<ComposeState> {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!isOwner(user?.id)) return { error: "Not authorized." };
  const parsed = schema.safeParse({ text: form.get("text"), accountIds: form.getAll("accountIds"), when: (form.get("when") as string) || undefined });
  if (!parsed.success) return { error: "Enter text and pick at least one account." };

  const ws = await getWorkspace(sb, user!.id);
  let runAt = new Date();
  if (parsed.data.when) { try { runAt = localToUtc(parsed.data.when, ws.timezone); } catch (e) { return { error: e instanceof Error ? e.message : "Invalid time" }; } }

  const { data: accts } = await sb.from("social_accounts").select("id,platform,status").in("id", parsed.data.accountIds);
  const draft = { caption: parsed.data.text, media: [] };
  const { data: post, error } = await sb.from("posts").insert({ workspace_id: ws.id, status: "scheduled", scheduled_at: runAt.toISOString(), content: { text: parsed.data.text } }).select("id,version").single();
  if (error || !post) return { error: "Could not save post." };

  const plan = planJobs(post.id, post.version, runAt, (accts ?? []).map((a) => ({ accountId: a.id, platform: a.platform, authorized: a.status === "connected", draft })));
  const rejected = plan.rejected.map((r) => `${r.accountId}: ${r.reasons.map((x) => (typeof x === "string" ? x : x.message)).join("; ")}`);
  if (plan.jobs.length === 0) { await sb.from("posts").update({ status: "draft" }).eq("id", post.id); return { error: "No valid destinations. Saved as draft.", rejected }; }

  await sb.from("post_destinations").insert(plan.jobs.map((j) => ({ post_id: post.id, account_id: j.accountId, variation: { text: parsed.data.text } })));
  const { error: je } = await sb.from("publishing_jobs").insert(plan.jobs.map((j) => ({ workspace_id: ws.id, post_id: post.id, post_version: j.postVersion, account_id: j.accountId, idempotency_key: j.idempotencyKey, run_at: j.runAt.toISOString() })));
  if (je) { await sb.from("posts").update({ status: "draft" }).eq("id", post.id); return { error: "Could not queue publishing jobs. Saved as draft." }; }
  revalidatePath("/queue");
  return { ok: parsed.data.when ? "Scheduled." : "Queued. It publishes within a minute.", rejected };
}
