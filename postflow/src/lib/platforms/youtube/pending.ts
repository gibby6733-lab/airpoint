import { decryptToken, encryptToken } from "../../crypto";
import type { Channel, GTokens } from "./oauth";

export interface Pending { tokens: { accessToken: string; refreshToken?: string; expiresAt: string; scopes: string[] }; channels: Channel[] }
export const PENDING_COOKIE = "pf_yt_pending";
/** Tokens wait here (encrypted, httpOnly, 10 min) between Google consent and the channel-selection step. */
export function sealPending(t: GTokens, channels: Channel[], key?: Buffer): string {
  return encryptToken(JSON.stringify({ tokens: { ...t, expiresAt: t.expiresAt.toISOString() }, channels } satisfies Pending), key);
}
export function openPending(v: string, key?: Buffer): Pending | null {
  try { return JSON.parse(decryptToken(v, key)) as Pending; } catch { return null; }
}
