import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { isOwner } from "@/lib/auth";
import { isConnectPlatform } from "@/lib/connect/pending";
import { missingEnv, newPkce, providers, redirectUriFor } from "@/lib/connect/providers";

export async function GET(req: NextRequest, ctx: { params: Promise<{ platform: string }> }) {
  const { platform } = await ctx.params;
  if (!isConnectPlatform(platform)) return new NextResponse("Not found", { status: 404 });
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!isOwner(user?.id)) return new NextResponse("Forbidden", { status: 403 });
  if (missingEnv(platform).length) return NextResponse.redirect(new URL(`/accounts?p=${platform}&s=notconfigured`, req.url));
  const { verifier, challenge, state } = newPkce();
  const res = NextResponse.redirect(providers[platform].authUrl({ redirectUri: redirectUriFor(platform), state, challenge }));
  res.cookies.set(`pf_oauth_${platform}`, JSON.stringify({ state, verifier }), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: `/api/connect/${platform}` });
  return res;
}
