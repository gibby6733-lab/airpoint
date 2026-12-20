export const dynamic = "force-dynamic";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isConnectPlatform, openPending, pendingCookie } from "@/lib/connect/pending";
import { providers } from "@/lib/connect/providers";
import { cancelConnect, confirmConnect } from "./actions";

export default async function Select({ params, searchParams }: { params: Promise<{ platform: string }>; searchParams: Promise<{ none?: string }> }) {
  const { platform } = await params;
  if (!isConnectPlatform(platform)) notFound();
  const pending = openPending(platform, (await cookies()).get(pendingCookie(platform))?.value ?? "");
  if (!pending) redirect(`/accounts?p=${platform}&s=invalid`);
  const { none } = await searchParams;
  const label = providers[platform].label;
  return (
    <form action={confirmConnect.bind(null, platform)} className="mx-auto max-w-md space-y-4">
      <h1 className="text-xl font-semibold text-center">Select {label} {platform === "youtube" ? "Channels" : "Account"}</h1>
      <ul className="space-y-2">
        {pending.candidates.map((c) => (
          <li key={c.id}>
            <label className="flex items-center gap-3 rounded-2xl bg-card border border-line p-3 has-[:checked]:border-accent">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.avatar ? <img src={c.avatar} alt="" width={40} height={40} className="rounded-full" /> : <div className="size-10 rounded-full bg-elevated" />}
              <div className="flex-1 min-w-0"><div className="font-medium truncate">{c.title}</div><div className="text-xs text-muted">{c.handle ?? label}</div></div>
              <input type="checkbox" name="id" value={c.id} defaultChecked className="size-5 accent-violet-500" />
            </label>
          </li>))}
      </ul>
      {none && <p role="alert" className="text-sm text-bad">Select at least one.</p>}
      <button className="w-full rounded-lg bg-accent hover:bg-accent-hover py-2.5 font-medium">Connect selected</button>
      <button formAction={cancelConnect.bind(null, platform)} className="w-full rounded-lg border border-line py-2.5 text-fg2">Cancel</button>
    </form>
  );
}
