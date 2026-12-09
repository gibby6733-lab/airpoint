import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const platform = searchParams.get("state") || "youtube";
  const back = (q) => NextResponse.redirect(`${origin}/social-connector?${q}`);

  if (!code) return back("error=google_denied");

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      redirect_uri: `${origin}/api/social-connector/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return back("error=google_token");
  const { access_token } = await tokenRes.json();

  const meRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!meRes.ok) return back("error=google_profile");
  const me = await meRes.json();

  // For YouTube, list the user's real channels so they can pick which to connect.
  let channels = [];
  if (platform === "youtube") {
    const yt = await fetch(
      "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
      { headers: { Authorization: `Bearer ${access_token}` } }
    );
    if (yt.ok) {
      const data = await yt.json();
      channels = (data.items || []).map((c) => ({
        id: c.id,
        name: c.snippet?.title,
        handle: c.snippet?.customUrl || "",
      }));
    }
  }

  // Only non-secret profile info goes to the browser. The access token is not stored.
  const profile = { email: me.email, name: me.name, picture: me.picture, platform, channels };
  const res = back(`connected=${encodeURIComponent(platform)}`);
  res.cookies.set("sc_profile", encodeURIComponent(JSON.stringify(profile)), {
    maxAge: 300,
    path: "/",
    sameSite: "lax",
  });
  return res;
}
