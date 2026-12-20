"use server";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { isOwner } from "@/lib/auth";
import { getWorkspace } from "@/lib/workspace";
import { cancelUpdate, retryUpdate, RETRY_FROM } from "@/lib/scheduling/transitions";

async function owner() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!isOwner(user?.id)) throw new Error("Not authorized");
  return { sb, user: user! };
}
const refresh = () => { revalidatePath("/queue"); revalidatePath("/failed"); };

export async function retryJob(id: string) {
  const { sb } = await owner();
  const { data: job } = await sb.from("publishing_jobs").select("status,attempts,post_id").eq("id", id).single();
  const upd = job && retryUpdate(job.status, job.attempts, new Date());
  if (!job || !upd) return;
  // Conditional on the status we read, so a concurrent worker change can't be overwritten.
  const { data: changed } = await sb.from("publishing_jobs").update({ ...upd, updated_at: new Date().toISOString() }).eq("id", id).in("status", [...RETRY_FROM]).select("id");
  if (changed?.length) await sb.from("posts").update({ status: "scheduled" }).eq("id", job.post_id).not("status", "in", "(canceled)");
  refresh();
}

export async function cancelJob(id: string) {
  const { sb } = await owner();
  const { data: job } = await sb.from("publishing_jobs").select("status,post_id").eq("id", id).single();
  const upd = job && cancelUpdate(job.status);
  if (!job || !upd) return;
  const { data: changed } = await sb.from("publishing_jobs").update({ ...upd, updated_at: new Date().toISOString() }).eq("id", id).eq("status", "queued").select("id");
  if (changed?.length) {
    const { count } = await sb.from("publishing_jobs").select("id", { count: "exact", head: true }).eq("post_id", job.post_id).neq("status", "canceled");
    if (count === 0) await sb.from("posts").update({ status: "canceled" }).eq("id", job.post_id);
  }
  refresh();
}

export async function setEmergencyStop(on: boolean) {
  const { sb, user } = await owner();
  const ws = await getWorkspace(sb, user.id);
  await sb.from("workspaces").update({ emergency_stop: on, updated_at: new Date().toISOString() }).eq("id", ws.id);
  await sb.from("activity_logs").insert({ workspace_id: ws.id, action: on ? "emergency_stop_on" : "emergency_stop_off" });
  refresh();
}
