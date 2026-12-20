// All X endpoints/scopes in one place. VERIFY against current official docs (docs.x.com) before go-live.
export const X = {
  authorizeUrl: "https://x.com/i/oauth2/authorize",
  tokenUrl: "https://api.x.com/2/oauth2/token",
  apiBase: "https://api.x.com/2",
  // media.write is intentionally omitted: media publishing is not enabled yet.
  scopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
} as const;
