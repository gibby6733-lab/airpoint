import type { Draft, Platform, ValidationIssue } from "../platforms/types";
import { adapters } from "../platforms/registry";

export interface Destination { accountId: string; platform: Platform; authorized: boolean; draft: Draft }
export interface PublishingJob {
  postId: string; postVersion: number; accountId: string; platform: Platform;
  runAt: Date; idempotencyKey: string; status: "queued";
}
export interface JobPlan { jobs: PublishingJob[]; rejected: { accountId: string; reasons: ValidationIssue[] | string[] }[] }

/** Stable key: one delivery per (post, version, account). Re-planning can never create a duplicate. */
export const idempotencyKey = (postId: string, version: number, accountId: string) => `${postId}:${version}:${accountId}`;

/**
 * One independent job per destination account. Invalid or unauthorized destinations are
 * rejected individually and never block the others.
 */
export function planJobs(postId: string, version: number, runAt: Date, dests: Destination[]): JobPlan {
  const seen = new Set<string>();
  const plan: JobPlan = { jobs: [], rejected: [] };
  for (const d of dests) {
    if (seen.has(d.accountId)) continue; // duplicate destination
    seen.add(d.accountId);
    if (!d.authorized) { plan.rejected.push({ accountId: d.accountId, reasons: ["Account is not authorized. Reconnect it."] }); continue; }
    const errors = adapters[d.platform].validatePost(d.draft).filter((i) => i.severity === "error");
    if (errors.length) { plan.rejected.push({ accountId: d.accountId, reasons: errors }); continue; }
    plan.jobs.push({ postId, postVersion: version, accountId: d.accountId, platform: d.platform, runAt, idempotencyKey: idempotencyKey(postId, version, d.accountId), status: "queued" });
  }
  return plan;
}

export interface JobState { postVersion: number; postDeleted: boolean; postCanceled: boolean; alreadyPublishedKeys: Set<string> }
/** Guard run by the worker right before publishing, so stale jobs cannot publish edited/deleted/canceled posts. */
export function shouldExecute(job: PublishingJob, s: JobState, emergencyStop: boolean): { run: boolean; reason?: string } {
  if (emergencyStop) return { run: false, reason: "Global emergency stop is active" };
  if (s.postDeleted) return { run: false, reason: "Post deleted" };
  if (s.postCanceled) return { run: false, reason: "Post canceled" };
  if (s.postVersion !== job.postVersion) return { run: false, reason: "Post edited since job was created" };
  if (s.alreadyPublishedKeys.has(job.idempotencyKey)) return { run: false, reason: "Already published" };
  return { run: true };
}

/** Exponential backoff with cap; attempt is 1-based. */
export function backoffMs(attempt: number, base = 30_000, cap = 3_600_000): number {
  return Math.min(cap, base * 2 ** (attempt - 1));
}

export type Outcome = "published" | "retry" | "reconcile" | "dead";
/** Ambiguous failures are never retried blindly: reconcile against the remote platform first. */
export function nextAction(result: { status: string; retryable?: boolean }, attempt: number, maxAttempts = 5): Outcome {
  if (result.status === "published" || result.status === "processing") return "published";
  if (result.status === "ambiguous") return "reconcile";
  if (result.retryable && attempt < maxAttempts) return "retry";
  return "dead";
}

export type PostStatus = "published" | "partially_published" | "failed" | "publishing";
export function rollupStatus(states: ("published" | "failed" | "queued" | "publishing")[]): PostStatus {
  if (states.some((s) => s === "queued" || s === "publishing")) return "publishing";
  const ok = states.filter((s) => s === "published").length;
  return ok === states.length ? "published" : ok === 0 ? "failed" : "partially_published";
}
