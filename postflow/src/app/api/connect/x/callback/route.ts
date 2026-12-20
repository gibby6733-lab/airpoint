import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isOwner } from "@/lib/auth";
import { exchangeCode } from "@/lib/platforms/x/oauth";
import { getMe } from "@/lib/platforms/x/api";
import { encryptToken } from "@/lib/crypto";
import { getWorkspace } from "@/lib/workspace";

const back = (req: NextRequest, q: string) => { const r = NextResponse.redirect(new URL(`/accounts?${q}`, req.url)); r.cookies.delete("pf_x_oauth"); return r; };
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function GET(req: NextRequest) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!isOwner(user?.id)) return new NextResponse("Forbidden", { status: 403 });

  const p = req.nextUrl.searchParams;
  if (p.get("error")) return back(req, "x=denied");
  let saved: { state: string; verifier: string };
  try { saved = JSON.parse(req.cookies.get("pf_x_oauth")?.value ?? ""); } catch { return back(req, "x=invalid"); }
  const code = p.get("code"), state = p.get("state");
  if (!code || !state || !same(state, saved.state)) return back(req, "x=invalid"); // CSRF / replay protection

  try {
    const cfg = { clientId: process.env.X_CLIENT_ID!, clientSecret: process.env.X_CLIENT_SECRET!, redirectUri: `${process.env.APP_URL}/api/connect/x/callback` };
    const tok = await exchangeCode(fetch, cfg, code, saved.verifier);
    const me = await getMe(fetch, tok.accessToken);
    const ws = await getWorkspace(sb, user!.id);
    const { data: acct, error } = await sb.from("social_accounts").upsert(
      { workspace_id: ws.id, platform: "x", remote_id: me.id, username: me.username, display_name: me.name, avatar_url: me.profile_image_url ?? null, status: "connected", last_synced_at: new Date().toISOString() },
      { onConflict: "workspace_id,platform,remote_id" }).select("id").single();
    if (error || !acct) throw new Error("account upsert failed");
    const { error: e2 } = await supabaseAdmin().from("social_authorizations").upsert({
      account_id: acct.id, access_token_enc: encryptToken(tok.accessToken),
      refresh_token_enc: tok.refreshToken ? encryptToken(tok.refreshToken) : null, expires_at: tok.expiresAt.toISOString(), scopes: tok.scopes, updated_at: new Date().toISOString(),
    });
    if (e2) throw new Error("authorization save failed");
    return back(req, "x=connected");
  } catch (e) {
    console.error("X connect failed:", e instanceof Error ? e.message : "unknown"); // message only, never tokens
    return back(req, "x=error");
  }
}
