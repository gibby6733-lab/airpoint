// Instagram API with Instagram Login. VERIFY endpoints/scopes against current Meta docs (written from memory).
import type { Fetch } from "../x/oauth";
import type { Candidate, Tokens } from "../../connect/pending";

export const IG = {
  authorizeUrl: "https://www.instagram.com/oauth/authorize",
  tokenUrl: "https://api.instagram.com/oauth/access_token",
  longLivedUrl: "https://graph.instagram.com/access_token",
  meUrl: "https://graph.instagram.com/me?fields=user_id,username,name,profile_picture_url,account_type",
  scopes: ["instagram_business_basic", "instagram_business_content_publish"],
} as const;

export const buildAuthUrl = (p: { clientId: string; redirectUri: string; state: string }) => {
  const u = new URL(IG.authorizeUrl);
  u.search = new URLSearchParams({ client_id: p.clientId, redirect_uri: p.redirectUri, response_type: "code", scope: IG.scopes.join(","), state: p.state }).toString();
  return u.toString();
};
export async function completeInstagram(f: Fetch, c: { clientId: string; clientSecret: string; redirectUri: string }, rawCode: string, now = new Date()): Promise<{ tokens: Tokens; candidates: Candidate[] }> {
  const code = rawCode.replace(/#_$/, ""); // Instagram appends "#_" to the code
  const r1 = await f(IG.tokenUrl, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(15_000),
    body: new URLSearchParams({ client_id: c.clientId, client_secret: c.clientSecret, grant_type: "authorization_code", redirect_uri: c.redirectUri, code }).toString() });
  if (!r1.ok) throw new Error(`Instagram token endpoint returned ${r1.status}`);
  const short = (await r1.json()) as { access_token: string };
  const r2 = await f(`${IG.longLivedUrl}?${new URLSearchParams({ grant_type: "ig_exchange_token", client_secret: c.clientSecret, access_token: short.access_token })}`, { signal: AbortSignal.timeout(15_000) });
  if (!r2.ok) throw new Error(`Instagram long-lived exchange returned ${r2.status}`);
  const long = (await r2.json()) as { access_token: string; expires_in: number };
  const r3 = await f(IG.meUrl, { headers: { authorization: `Bearer ${long.access_token}` }, signal: AbortSignal.timeout(15_000) });
  if (!r3.ok) throw new Error(`Instagram profile lookup returned ${r3.status}`);
  const me = (await r3.json()) as { user_id?: string; id?: string; username: string; name?: string; profile_picture_url?: string };
  // No refresh token: the long-lived access token itself is refreshed (~60 day lifetime).
  return { tokens: { accessToken: long.access_token, expiresAt: new Date(now.getTime() + long.expires_in * 1000), scopes: [...IG.scopes] },
    candidates: [{ id: (me.user_id ?? me.id)!, title: me.name || me.username, handle: `@${me.username}`, avatar: me.profile_picture_url }] };
}
