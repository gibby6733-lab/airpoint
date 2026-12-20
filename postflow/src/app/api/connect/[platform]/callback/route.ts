import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { supabaseServer } from "@/lib/supabase/server";
import { isOwner } from "@/lib/auth";
import { isConnectPlatform, pendingCookie, sealPending } from "@/lib/connect/pending";
import { providers, redirectUriFor } from "@/lib/connect/providers";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function GET(req: NextRequest, ctx: { params: Promise<{ platform: string }> }) {
  const { platform } = await ctx.params;
  if (!isConnectPlatform(platform)) return new NextResponse("Not found", { status: 404 });
  const back = (s: string) => { const r = NextResponse.redirect(new URL(`/accounts?p=${platform}&s=${s}`, req.url)); r.cookies.delete({ name: `pf_oauth_${platform}`, path: `/api/connect/${platform}` }); return r; };

  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!isOwner(user?.id)) return new NextResponse("Forbidden", { status: 403 });
  const q = req.nextUrl.searchParams;
  if (q.get("error")) return back("denied");
  let saved: { state: string; verifier: string };
  try { saved = JSON.parse(req.cookies.get(`pf_oauth_${platform}`)?.value ?? ""); } catch { return back("invalid"); }
  const code = q.get("code"), state = q.get("state");
  if (!code || !state || !same(state, saved.state)) return back("invalid"); // CSRF / replay protection

  try {
    const out = await providers[platform].complete(code, saved.verifier, redirectUriFor(platform));
    if ("error" in out) return back(out.error);
    const res = NextResponse.redirect(new URL(`/accounts/connect/${platform}`, req.url));
    res.cookies.delete({ name: `pf_oauth_${platform}`, path: `/api/connect/${platform}` });
    res.cookies.set(pendingCookie(platform), sealPending(platform, out.tokens, out.candidates), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: "/accounts" });
    return res;
  } catch (e) {
    console.error(`${platform} connect failed:`, e instanceof Error ? e.message : "unknown"); // message only, never tokens
    return back("error");
  }
}
