"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isOwner } from "@/lib/auth";
import { encryptToken } from "@/lib/crypto";
import { getWorkspace } from "@/lib/workspace";
import { PENDING_COOKIE, openPending } from "@/lib/platforms/youtube/pending";

export async function cancelYouTube() { (await cookies()).delete({ name: PENDING_COOKIE, path: "/accounts" }); redirect("/accounts"); }

export async function confirmYouTube(form: FormData) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!isOwner(user?.id)) redirect("/login");
  const jar = await cookies();
  const pending = openPending(jar.get(PENDING_COOKIE)?.value ?? "");
  if (!pending) redirect("/accounts?yt=invalid");
  const chosen = new Set(form.getAll("channelId").map(String));
  const picked = pending.channels.filter((c) => chosen.has(c.id)); // only channels Google actually returned
  if (picked.length === 0) redirect("/accounts/connect/youtube?none=1");

  const ws = await getWorkspace(sb, user!.id);
  const admin = supabaseAdmin();
  for (const c of picked) {
    const { data: acct, error } = await sb.from("social_accounts").upsert(
      { workspace_id: ws.id, platform: "youtube", remote_id: c.id, username: c.handle ?? null, display_name: c.title, avatar_url: c.avatar ?? null, status: "connected", last_synced_at: new Date().toISOString() },
      { onConflict: "workspace_id,platform,remote_id" }).select("id").single();
    if (error || !acct) redirect("/accounts?yt=error");
    const { error: e2 } = await admin.from("social_authorizations").upsert({
      account_id: acct.id, access_token_enc: encryptToken(pending.tokens.accessToken), refresh_token_enc: pending.tokens.refreshToken ? encryptToken(pending.tokens.refreshToken) : null,
      expires_at: pending.tokens.expiresAt, scopes: pending.tokens.scopes, updated_at: new Date().toISOString() });
    if (e2) redirect("/accounts?yt=error");
  }
  jar.delete({ name: PENDING_COOKIE, path: "/accounts" });
  redirect(`/accounts?yt=connected&n=${picked.length}`);
}
