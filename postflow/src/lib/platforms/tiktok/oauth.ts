// TikTok Login Kit (web). VERIFY endpoints/scopes against current TikTok docs (written from memory).
import type { Fetch } from "../x/oauth";
import type { Candidate, Tokens } from "../../connect/pending";

export const TT = {
  authorizeUrl: "https://www.tiktok.com/v2/auth/authorize/",
  tokenUrl: "https://open.tiktokapis.com/v2/oauth/token/",
  userUrl: "https://open.tiktokapis.com/v2/user/info/?fields=open_id,avatar_url,display_name",
  scopes: ["user.info.basic", "video.publish"],
} as const;

export const buildAuthUrl = (p: { clientKey: string; redirectUri: string; state: string }) => {
  const u = new URL(TT.authorizeUrl);
  u.search = new URLSearchParams({ client_key: p.clientKey, scope: TT.scopes.join(","), response_type: "code", redirect_uri: p.redirectUri, state: p.state }).toString();
  return u.toString();
};
export async function completeTikTok(f: Fetch, c: { clientKey: string; clientSecret: string; redirectUri: string }, code: string, now = new Date()): Promise<{ tokens: Tokens; candidates: Candidate[] }> {
  const r1 = await f(TT.tokenUrl, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(15_000),
    body: new URLSearchParams({ client_key: c.clientKey, client_secret: c.clientSecret, code, grant_type: "authorization_code", redirect_uri: c.redirectUri }).toString() });
  if (!r1.ok) throw new Error(`TikTok token endpoint returned ${r1.status}`);
  const t = (await r1.json()) as { access_token?: string; refresh_token?: string; expires_in?: number; open_id?: string; scope?: string };
  if (!t.access_token || !t.expires_in || !t.open_id) throw new Error("TikTok token response incomplete"); // TikTok can return 200 with an error body
  const r2 = await f(TT.userUrl, { headers: { authorization: `Bearer ${t.access_token}` }, signal: AbortSignal.timeout(15_000) });
  if (!r2.ok) throw new Error(`TikTok user info returned ${r2.status}`);
  const u = ((await r2.json()) as { data?: { user?: { open_id?: string; display_name?: string; avatar_url?: string } } }).data?.user;
  return { tokens: { accessToken: t.access_token, refreshToken: t.refresh_token, expiresAt: new Date(now.getTime() + t.expires_in * 1000), scopes: (t.scope ?? "").split(",").filter(Boolean) },
    candidates: [{ id: u?.open_id ?? t.open_id, title: u?.display_name ?? "TikTok account", avatar: u?.avatar_url }] };
}
