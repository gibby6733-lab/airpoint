import { createHash, randomBytes } from "node:crypto";
import { X } from "./config";

export type Fetch = typeof fetch;
const b64url = (b: Buffer) => b.toString("base64url");

export function newPkce() {
  const verifier = b64url(randomBytes(32));
  return { verifier, challenge: b64url(createHash("sha256").update(verifier).digest()), state: b64url(randomBytes(24)) };
}
export const challengeFor = (verifier: string) => b64url(createHash("sha256").update(verifier).digest());

export function buildAuthUrl(p: { clientId: string; redirectUri: string; state: string; challenge: string }): string {
  const u = new URL(X.authorizeUrl);
  u.search = new URLSearchParams({
    response_type: "code", client_id: p.clientId, redirect_uri: p.redirectUri,
    scope: X.scopes.join(" "), state: p.state, code_challenge: p.challenge, code_challenge_method: "S256",
  }).toString();
  return u.toString();
}

export interface Tokens { accessToken: string; refreshToken?: string; expiresAt: Date; scopes: string[] }
const basic = (id: string, secret: string) => "Basic " + Buffer.from(`${id}:${secret}`).toString("base64");

async function tokenRequest(f: Fetch, cfg: { clientId: string; clientSecret: string }, body: Record<string, string>, now: Date): Promise<Tokens> {
  const res = await f(X.tokenUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", authorization: basic(cfg.clientId, cfg.clientSecret) },
    body: new URLSearchParams(body).toString(),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`X token endpoint returned ${res.status}`); // never include body: may echo secrets
  const j = (await res.json()) as { access_token: string; refresh_token?: string; expires_in: number; scope?: string };
  return { accessToken: j.access_token, refreshToken: j.refresh_token, expiresAt: new Date(now.getTime() + j.expires_in * 1000), scopes: (j.scope ?? "").split(" ").filter(Boolean) };
}
export const exchangeCode = (f: Fetch, cfg: { clientId: string; clientSecret: string; redirectUri: string }, code: string, verifier: string, now = new Date()) =>
  tokenRequest(f, cfg, { grant_type: "authorization_code", code, redirect_uri: cfg.redirectUri, code_verifier: verifier, client_id: cfg.clientId }, now);
/** X rotates refresh tokens: the caller MUST persist the returned refreshToken. */
export const refreshTokens = (f: Fetch, cfg: { clientId: string; clientSecret: string }, refreshToken: string, now = new Date()) =>
  tokenRequest(f, cfg, { grant_type: "refresh_token", refresh_token: refreshToken, client_id: cfg.clientId }, now);
