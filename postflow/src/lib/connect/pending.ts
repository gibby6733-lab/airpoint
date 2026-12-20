import { decryptToken, encryptToken } from "../crypto";

export type ConnectPlatform = "instagram" | "tiktok" | "youtube" | "x";
export const CONNECT_PLATFORMS: ConnectPlatform[] = ["youtube", "instagram", "tiktok", "x"];
export const isConnectPlatform = (s: string): s is ConnectPlatform => (CONNECT_PLATFORMS as string[]).includes(s);

export interface Tokens { accessToken: string; refreshToken?: string; expiresAt: Date; scopes: string[] }
/** Something the user can choose to connect (a channel, a profile). */
export interface Candidate { id: string; title: string; handle?: string; avatar?: string }
export interface Pending { platform: ConnectPlatform; tokens: Omit<Tokens, "expiresAt"> & { expiresAt: string }; candidates: Candidate[] }

export const pendingCookie = (p: ConnectPlatform) => `pf_pending_${p}`;
/** Tokens wait here (AES-GCM, httpOnly, 10 min) between provider consent and the user's confirmation. */
export function sealPending(platform: ConnectPlatform, t: Tokens, candidates: Candidate[], key?: Buffer): string {
  return encryptToken(JSON.stringify({ platform, tokens: { ...t, expiresAt: t.expiresAt.toISOString() }, candidates } satisfies Pending), key);
}
export function openPending(platform: ConnectPlatform, v: string, key?: Buffer): Pending | null {
  try { const p = JSON.parse(decryptToken(v, key)) as Pending; return p.platform === platform ? p : null; } catch { return null; }
}
