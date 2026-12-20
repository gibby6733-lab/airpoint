import type { PublishResult } from "../platforms/types";
import { backoffMs, nextAction, shouldExecute, type JobState, type PublishingJob } from "./engine";

export interface JobRow { id: string; post_id: string; post_version: number; account_id: string; idempotency_key: string; status: string; attempts: number; platform?: string }
export interface JobUpdate { status: "queued" | "published" | "failed" | "needs_reconcile" | "dead" | "canceled"; runAt?: Date; remoteId?: string; error?: string; attempt?: { outcome: string; code?: string; message?: string } }

export interface RunnerDeps {
  loadState(job: JobRow): Promise<JobState & { emergencyStop: boolean }>;
  publish(job: JobRow): Promise<PublishResult>;
  /** Returns remote id if the post already exists on the platform, else null. Throws if it can't tell. */
  reconcile(job: JobRow): Promise<string | null>;
  save(job: JobRow, u: JobUpdate): Promise<void>;
  now(): Date;
}

export async function runJob(job: JobRow, d: RunnerDeps): Promise<JobUpdate["status"] | "released"> {
  const s = await d.loadState(job);
  const pj: PublishingJob = { postId: job.post_id, postVersion: job.post_version, accountId: job.account_id, platform: (job.platform ?? "x") as PublishingJob["platform"], runAt: d.now(), idempotencyKey: job.idempotency_key, status: "queued" };
  const g = shouldExecute(pj, s, s.emergencyStop);
  if (!g.run) {
    if (s.emergencyStop) { await d.save(job, { status: "queued", runAt: new Date(d.now().getTime() + 60_000), attempt: { outcome: "paused", message: g.reason } }); return "released"; }
    await d.save(job, { status: "canceled", error: g.reason, attempt: { outcome: "skipped", message: g.reason } });
    return "canceled";
  }

  if (job.status === "needs_reconcile") {
    try {
      const found = await d.reconcile(job);
      if (found) { await d.save(job, { status: "published", remoteId: found, attempt: { outcome: "reconciled_published" } }); return "published"; }
    } catch (e) {
      // Cannot determine remote state: stay in reconcile and look again later. Do NOT publish.
      await d.save(job, { status: "needs_reconcile", runAt: new Date(d.now().getTime() + backoffMs(job.attempts + 1)), error: e instanceof Error ? e.message : "reconcile failed", attempt: { outcome: "reconcile_error" } });
      return "needs_reconcile";
    }
    // Confirmed absent on the platform: safe to publish below.
  }

  const attempt = job.attempts + 1;
  const r = await d.publish(job);
  const a = nextAction(r, attempt);
  if (r.status === "published" || r.status === "processing") {
    await d.save(job, { status: "published", remoteId: r.remoteId, attempt: { outcome: r.status } }); return "published";
  }
  if (a === "reconcile") { await d.save(job, { status: "needs_reconcile", runAt: new Date(d.now().getTime() + 30_000), error: "message" in r ? r.message : undefined, attempt: { outcome: "ambiguous", message: "message" in r ? r.message : undefined } }); return "needs_reconcile"; }
  const code = r.status === "failed" ? r.code : undefined, message = r.status === "failed" ? r.message : undefined;
  if (a === "retry") { await d.save(job, { status: "queued", runAt: new Date(d.now().getTime() + backoffMs(attempt)), error: message, attempt: { outcome: "retry", code, message } }); return "queued"; }
  await d.save(job, { status: "dead", error: message, attempt: { outcome: "failed", code, message } }); return "dead";
}
