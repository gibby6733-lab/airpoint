export const dynamic = "force-dynamic";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PENDING_COOKIE, openPending } from "@/lib/platforms/youtube/pending";
import { confirmYouTube, cancelYouTube } from "./actions";

export default async function SelectChannels({ searchParams }: { searchParams: Promise<{ none?: string }> }) {
  const pending = openPending((await cookies()).get(PENDING_COOKIE)?.value ?? "");
  if (!pending) redirect("/accounts?yt=invalid");
  const { none } = await searchParams;
  return (
    <form action={confirmYouTube} className="mx-auto max-w-md space-y-4">
      <h1 className="text-xl font-semibold text-center">Select Channels</h1>
      <ul className="space-y-2">
        {pending.channels.map((c) => (
          <li key={c.id}>
            <label className="flex items-center gap-3 rounded-2xl bg-card border border-line p-3 has-[:checked]:border-accent">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.avatar ? <img src={c.avatar} alt="" width={40} height={40} className="rounded-full" /> : <div className="size-10 rounded-full bg-elevated" />}
              <div className="flex-1 min-w-0"><div className="font-medium truncate">{c.title}</div><div className="text-xs text-muted">{c.handle ?? "Channel"}</div></div>
              <input type="checkbox" name="channelId" value={c.id} defaultChecked className="size-5 accent-violet-500" />
            </label>
          </li>))}
      </ul>
      {none && <p role="alert" className="text-sm text-bad">Select at least one channel.</p>}
      <p className="text-xs text-muted">By submitting videos to YouTube you acknowledge you agree to YouTube&apos;s Terms of Service and Community Guidelines.</p>
      <button className="w-full rounded-lg bg-accent hover:bg-accent-hover py-2.5 font-medium">Connect selected</button>
      <button formAction={cancelYouTube} className="w-full rounded-lg border border-line py-2.5 text-fg2">Cancel</button>
    </form>
  );
}
