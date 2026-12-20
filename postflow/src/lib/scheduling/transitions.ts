/** Owner-initiated job state changes. Pure so the safety rules are testable. */
export type JobStatus = "queued" | "locked" | "publishing" | "published" | "failed" | "needs_reconcile" | "dead" | "canceled";
export const isFailedStatus = (s: string) => s === "dead" || s === "failed";
export const isAttentionStatus = (s: string) => s === "needs_reconcile";
export const isInFlight = (s: string) => s === "locked" || s === "publishing";

/**
 * Retry never blindly re-publishes. A job that has been attempted goes through reconcile first
 * (the worker checks whether the post already exists, and only publishes if confirmed absent).
 * Published, canceled, queued and in-flight jobs cannot be retried.
 */
export function retryUpdate(status: string, attempts: number, now: Date) {
  if (!isFailedStatus(status) && status !== "needs_reconcile") return null;
  return { status: attempts > 0 || status === "needs_reconcile" ? "needs_reconcile" : "queued", run_at: now.toISOString(), attempts: 0, last_error: null, locked_by: null, locked_until: null };
}
/** Only jobs not yet picked up can be canceled; an in-flight or reconciling job may already be live. */
export function cancelUpdate(status: string) {
  return status === "queued" ? { status: "canceled", last_error: "Canceled by owner" } : null;
}
export const RETRY_FROM = ["dead", "failed", "needs_reconcile"] as const;
