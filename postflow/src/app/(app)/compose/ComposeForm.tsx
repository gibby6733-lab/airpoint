"use client";
import { useActionState, useState } from "react";
import { createPost } from "./actions";

export function ComposeForm({ accounts }: { accounts: { id: string; username: string | null }[] }) {
  const [state, action, pending] = useActionState(createPost, undefined);
  const [len, setLen] = useState(0);
  return (
    <form action={action} className="space-y-4 rounded-2xl bg-card border border-line p-5">
      <fieldset className="flex flex-wrap gap-3">
        <legend className="text-xs text-muted mb-1">Post to</legend>
        {accounts.map((a) => (
          <label key={a.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="accountIds" value={a.id} defaultChecked /> X @{a.username}</label>
        ))}
      </fieldset>
      <div>
        <textarea name="text" rows={5} required onChange={(e) => setLen(e.target.value.length)} placeholder="What's happening?" className="w-full rounded-lg bg-bg2 border border-line p-3" />
        <div className={`text-xs mt-1 ${len > 280 ? "text-bad" : "text-muted"}`}>{len}/280</div>
      </div>
      <label className="block text-sm text-fg2">Schedule (your timezone, leave empty to post now)
        <input type="datetime-local" name="when" className="mt-1 block rounded-lg bg-bg2 border border-line px-3 py-2" />
      </label>
      {state?.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm text-ok">{state.ok}</p>}
      {state?.rejected?.map((r) => <p key={r} className="text-xs text-warn">{r}</p>)}
      <button disabled={pending} className="rounded-lg bg-accent hover:bg-accent-hover px-4 py-2 font-medium disabled:opacity-60">{pending ? "Saving…" : "Publish / Schedule"}</button>
    </form>
  );
}
