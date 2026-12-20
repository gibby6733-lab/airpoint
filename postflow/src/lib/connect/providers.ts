import { newPkce, buildAuthUrl as xUrl, exchangeCode as xExchange } from "../platforms/x/oauth";
import { getMe } from "../platforms/x/api";
import { buildAuthUrl as ytUrl, exchangeCode as ytExchange, listChannels } from "../platforms/youtube/oauth";
import { buildAuthUrl as igUrl, completeInstagram } from "../platforms/instagram/oauth";
import { buildAuthUrl as ttUrl, completeTikTok } from "../platforms/tiktok/oauth";
import type { Candidate, ConnectPlatform, Tokens } from "./pending";

export interface Provider {
  label: string;
  /** Names of env vars that must be set; checked before starting so failures are explicit. */
  env: string[];
  usesPkce: boolean;
  authUrl(a: { redirectUri: string; state: string; challenge: string }): string;
  complete(code: string, verifier: string, redirectUri: string): Promise<{ tokens: Tokens; candidates: Candidate[] } | { error: string }>;
}
const e = (k: string) => process.env[k]!;

export const providers: Record<ConnectPlatform, Provider> = {
  youtube: {
    label: "YouTube", env: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"], usesPkce: true,
    authUrl: (a) => ytUrl({ clientId: e("GOOGLE_CLIENT_ID"), ...a }),
    async complete(code, verifier, redirectUri) {
      const tokens = await ytExchange(fetch, { clientId: e("GOOGLE_CLIENT_ID"), clientSecret: e("GOOGLE_CLIENT_SECRET"), redirectUri }, code, verifier);
      if (!tokens.refreshToken) return { error: "norefresh" };
      const candidates = await listChannels(fetch, tokens.accessToken);
      return candidates.length ? { tokens, candidates } : { error: "nochannel" };
    },
  },
  x: {
    label: "X", env: ["X_CLIENT_ID", "X_CLIENT_SECRET"], usesPkce: true,
    authUrl: (a) => xUrl({ clientId: e("X_CLIENT_ID"), ...a }),
    async complete(code, verifier, redirectUri) {
      const tokens = await xExchange(fetch, { clientId: e("X_CLIENT_ID"), clientSecret: e("X_CLIENT_SECRET"), redirectUri }, code, verifier);
      const me = await getMe(fetch, tokens.accessToken);
      return { tokens, candidates: [{ id: me.id, title: me.name, handle: `@${me.username}`, avatar: me.profile_image_url }] };
    },
  },
  instagram: {
    label: "Instagram", env: ["META_APP_ID", "META_APP_SECRET"], usesPkce: false,
    authUrl: (a) => igUrl({ clientId: e("META_APP_ID"), redirectUri: a.redirectUri, state: a.state }),
    complete: (code, _v, redirectUri) => completeInstagram(fetch, { clientId: e("META_APP_ID"), clientSecret: e("META_APP_SECRET"), redirectUri }, code),
  },
  tiktok: {
    label: "TikTok", env: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"], usesPkce: false,
    authUrl: (a) => ttUrl({ clientKey: e("TIKTOK_CLIENT_KEY"), redirectUri: a.redirectUri, state: a.state }),
    complete: (code, _v, redirectUri) => completeTikTok(fetch, { clientKey: e("TIKTOK_CLIENT_KEY"), clientSecret: e("TIKTOK_CLIENT_SECRET"), redirectUri }, code),
  },
};
export const redirectUriFor = (p: ConnectPlatform) => `${process.env.APP_URL}/api/connect/${p}/callback`;
export const missingEnv = (p: ConnectPlatform) => providers[p].env.filter((k) => !process.env[k]);
export { newPkce };
