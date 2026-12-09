import { NextResponse } from "next/server";

// Starts real Google sign-in. Needs GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET.
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const platform = searchParams.get("platform") || "youtube";
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    return NextResponse.redirect(`${origin}/social-connector?error=google_not_configured`);
  }

  const scopes = ["openid", "email", "profile"];
  if (platform === "youtube") scopes.push("https://www.googleapis.com/auth/youtube.readonly");

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", `${origin}/api/social-connector/google/callback`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scopes.join(" "));
  url.searchParams.set("access_type", "online");
  url.searchParams.set("prompt", "select_account");
  url.searchParams.set("state", platform);
  return NextResponse.redirect(url.toString());
}
