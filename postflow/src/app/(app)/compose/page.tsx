export const dynamic = "force-dynamic";
import { supabaseServer } from "@/lib/supabase/server";
import { ComposeForm } from "./ComposeForm";
import { EmptyState } from "@/components/EmptyState";

export default async function Compose() {
  const sb = await supabaseServer();
  const { data } = await sb.from("social_accounts").select("id,username,platform,status").eq("platform", "x").eq("status", "connected");
  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight">Create Post</h1>
      {data?.length ? <ComposeForm accounts={data} /> : <EmptyState title="Connect an X account first" body="Go to Connected Accounts and connect X to publish." />}
    </div>
  );
}
