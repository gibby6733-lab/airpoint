import { DateTime } from "luxon";
import { ConfirmButton } from "./ConfirmButton";
import { cancelJob, retryJob } from "@/app/(app)/queue/actions";
import { isFailedStatus, isInFlight } from "@/lib/scheduling/transitions";

export interface JobView {
  id: string; status: string; run_at: string; attempts: number; last_error: string | null; remote_id: string | null;
  social_accounts: { platform: string; username: string | null; display_name: string | null } | null;
  posts: { content: { text?: string } | null } | null;
  history?: { outcome: string; error_code: string | null; error_message: string | null; started_at: string }[];
}
const LABEL: Record<string, string> = { queued: "Queued", locked: "Starting", publishing: "Publishing", needs_reconcile: "Verifying with platform", dead: "Failed", failed: "Failed", canceled: "Canceled", published: "Published" };
const TONE: Record<string, string> = { queued: "text-accent-hover", locked: "text-blue-400", publishing: "text-blue-400", needs_reconcile: "text-warn", dead: "text-bad", failed: "text-bad", canceled: "text-muted", published: "text-ok" };

export function JobCard({ job, zone }: { job: JobView; zone: string }) {
  const a = job.social_accounts;
  const when = DateTime.fromISO(job.run_at, { zone }).toFormat("LLL d, h:mm a ZZZZ");
  const text = (job.posts?.content?.text ?? "").slice(0, 140);
  return (
    <li className="rounded-2xl bg-card border border-line p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-fg2">{(a?.platform ?? "?").toUpperCase()} · {a?.username ? `@${a.username}` : a?.display_name}</span>
        <span className={TONE[job.status] ?? "text-fg2"}>{LABEL[job.status] ?? job.status}</span>
      </div>
      <p className="text-sm whitespace-pre-wrap break-words">{text || <span className="text-muted">(no text)</span>}</p>
      <div className="text-xs text-muted">{isFailedStatus(job.status) ? "Was due" : "Due"} {when}{job.attempts > 0 && ` · ${job.attempts} attempt${job.attempts === 1 ? "" : "s"}`}</div>
      {job.last_error && <p role="note" className="text-xs text-warn">{job.last_error}</p>}
      {job.history && job.history.length > 0 && (
        <details className="text-xs text-muted"><summary className="cursor-pointer">Attempt history</summary>
          <ul className="mt-1 space-y-0.5">{job.history.map((h, i) => <li key={i}>{DateTime.fromISO(h.started_at, { zone }).toFormat("LLL d h:mm:ss a")} — {h.outcome}{h.error_code ? ` (${h.error_code})` : ""}{h.error_message ? `: ${h.error_message}` : ""}</li>)}</ul></details>)}
      <div className="flex gap-2 pt-1">
        {(isFailedStatus(job.status) || job.status === "needs_reconcile") && (
          <ConfirmButton action={retryJob.bind(null, job.id)} message="Retry? PostFlow first checks whether the post already went live and only publishes if it did not." className="rounded-lg bg-accent hover:bg-accent-hover px-3 py-1.5 text-xs font-medium">
            {job.status === "needs_reconcile" ? "Check again" : "Retry (verifies first)"}</ConfirmButton>)}
        {job.status === "queued" && <ConfirmButton action={cancelJob.bind(null, job.id)} message="Cancel this scheduled post for this account?">Cancel</ConfirmButton>}
        {isInFlight(job.status) && <span className="text-xs text-muted">In progress. It cannot be canceled now.</span>}
      </div>
    </li>
  );
}
