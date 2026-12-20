import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { supabaseServer } from "@/lib/supabase/server";
import { isOwner } from "@/lib/auth";
import { exchangeCode, listChannels } from "@/lib/platforms/youtube/oauth";
import { PENDING_COOKIE, sealPending } from "@/lib/platforms/youtube/pending";

const back = (req: NextRequest, q: string) => { const r = NextResponse.redirect(new URL(`/accounts?${q}`, req.url)); r.cookies.delete({ name: "pf_yt_oauth", path: "/api/connect/youtube" }); return r; };
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function GET(req: NextRequest) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!isOwner(user?.id)) return new NextResponse("Forbidden", { status: 403 });
  const p = req.nextUrl.searchParams;
  if (p.get("error")) return back(req, "yt=denied");
  let saved: { state: string; verifier: string };
  try { saved = JSON.parse(req.cookies.get("pf_yt_oauth")?.value ?? ""); } catch { return back(req, "yt=invalid"); }
  const code = p.get("code"), state = p.get("state");
  if (!code || !state || !same(state, saved.state)) return back(req, "yt=invalid");
  try {
    const tok = await exchangeCode(fetch, { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET!, redirectUri: `${process.env.APP_URL}/api/connect/youtube/callback` }, code, saved.verifier);
    if (!tok.refreshToken) return back(req, "yt=norefresh");
    const channels = await listChannels(fetch, tok.accessToken);
    if (channels.length === 0) return back(req, "yt=nochannel");
    const res = NextResponse.redirect(new URL("/accounts/connect/youtube", req.url));
    res.cookies.delete({ name: "pf_yt_oauth", path: "/api/connect/youtube" });
    res.cookies.set(PENDING_COOKIE, sealPending(tok, channels), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: "/accounts" });
    return res;
  } catch (e) {
    console.error("YouTube connect failed:", e instanceof Error ? e.message : "unknown");
    return back(req, "yt=error");
  }
}
