import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { isOwner } from "@/lib/auth";
import { buildAuthUrl, newPkce } from "@/lib/platforms/youtube/oauth";

export async function GET() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!isOwner(user?.id)) return new NextResponse("Forbidden", { status: 403 });
  const { verifier, challenge, state } = newPkce();
  const res = NextResponse.redirect(buildAuthUrl({ clientId: process.env.GOOGLE_CLIENT_ID!, redirectUri: `${process.env.APP_URL}/api/connect/youtube/callback`, state, challenge }));
  res.cookies.set("pf_yt_oauth", JSON.stringify({ state, verifier }), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: "/api/connect/youtube" });
  return res;
}
