import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { isOwner } from "@/lib/auth";
import { buildAuthUrl, newPkce } from "@/lib/platforms/x/oauth";

export async function GET() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!isOwner(user?.id)) return new NextResponse("Forbidden", { status: 403 });
  const { verifier, challenge, state } = newPkce();
  const url = buildAuthUrl({ clientId: process.env.X_CLIENT_ID!, redirectUri: `${process.env.APP_URL}/api/connect/x/callback`, state, challenge });
  const res = NextResponse.redirect(url);
  res.cookies.set("pf_x_oauth", JSON.stringify({ state, verifier }), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: "/api/connect/x" });
  return res;
}
