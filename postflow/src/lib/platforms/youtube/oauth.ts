import { YT } from "./config";
import type { Fetch } from "../x/oauth";
export { newPkce, challengeFor } from "../x/oauth";

export function buildAuthUrl(p: { clientId: string; redirectUri: string; state: string; challenge: string }): string {
  const u = new URL(YT.authorizeUrl);
  u.search = new URLSearchParams({
    response_type: "code", client_id: p.clientId, redirect_uri: p.redirectUri, scope: YT.scopes.join(" "),
    state: p.state, code_challenge: p.challenge, code_challenge_method: "S256",
    access_type: "offline",           // get a refresh token
    prompt: "consent select_account", // always show account/brand picker + consent so a refresh token is issued
    include_granted_scopes: "true",
  }).toString();
  return u.toString();
}

export interface GTokens { accessToken: string; refreshToken?: string; expiresAt: Date; scopes: string[] }
async function tokenReq(f: Fetch, body: Record<string, string>, now: Date): Promise<GTokens> {
  const res = await f(YT.tokenUrl, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body).toString(), signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`Google token endpoint returned ${res.status}`); // never include body
  const j = (await res.json()) as { access_token: string; refresh_token?: string; expires_in: number; scope?: string };
  return { accessToken: j.access_token, refreshToken: j.refresh_token, expiresAt: new Date(now.getTime() + j.expires_in * 1000), scopes: (j.scope ?? "").split(" ").filter(Boolean) };
}
export const exchangeCode = (f: Fetch, c: { clientId: string; clientSecret: string; redirectUri: string }, code: string, verifier: string, now = new Date()) =>
  tokenReq(f, { grant_type: "authorization_code", code, redirect_uri: c.redirectUri, code_verifier: verifier, client_id: c.clientId, client_secret: c.clientSecret }, now);
/** Google does not rotate refresh tokens; keep the stored one. */
export const refreshAccess = (f: Fetch, c: { clientId: string; clientSecret: string }, refreshToken: string, now = new Date()) =>
  tokenReq(f, { grant_type: "refresh_token", refresh_token: refreshToken, client_id: c.clientId, client_secret: c.clientSecret }, now);

export interface Channel { id: string; title: string; handle?: string; avatar?: string }
export async function listChannels(f: Fetch, token: string): Promise<Channel[]> {
  const res = await f(YT.channelsUrl, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`YouTube channels.list returned ${res.status}`);
  const j = (await res.json()) as { items?: { id: string; snippet: { title: string; customUrl?: string; thumbnails?: { default?: { url: string } } } }[] };
  return (j.items ?? []).map((i) => ({ id: i.id, title: i.snippet.title, handle: i.snippet.customUrl, avatar: i.snippet.thumbnails?.default?.url }));
}
