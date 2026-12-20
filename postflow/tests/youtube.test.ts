import { describe, it, expect, vi } from "vitest";
import { randomBytes } from "node:crypto";
import { buildAuthUrl, exchangeCode, refreshAccess, listChannels } from "@/lib/platforms/youtube/oauth";
import { sealPending, openPending } from "@/lib/platforms/youtube/pending";

const resp = (s: number, b: unknown = {}) => new Response(JSON.stringify(b), { status: s });
const f = (r: Response) => vi.fn(async () => r) as unknown as typeof fetch;

describe("YouTube OAuth", () => {
  it("requests offline access, account picker, PKCE and no write-everything scope", () => {
    const u = new URL(buildAuthUrl({ clientId: "c", redirectUri: "https://a/cb", state: "s", challenge: "ch" }));
    expect(u.searchParams.get("access_type")).toBe("offline");
    expect(u.searchParams.get("prompt")).toContain("select_account");
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    const sc = u.searchParams.get("scope")!;
    expect(sc).toContain("youtube.upload");
    expect(sc).not.toMatch(/auth\/youtube(\s|$)/); // full-account scope not requested
  });
  it("parses tokens", async () => {
    const t = await exchangeCode(f(resp(200, { access_token: "a", refresh_token: "r", expires_in: 3600, scope: "x y" })), { clientId: "c", clientSecret: "s", redirectUri: "u" }, "code", "v", new Date("2026-01-01T00:00:00Z"));
    expect(t.expiresAt.toISOString()).toBe("2026-01-01T01:00:00.000Z"); expect(t.scopes).toEqual(["x", "y"]);
  });
  it("token errors don't leak body", async () => {
    await expect(refreshAccess(f(resp(400, { error: "leak" })), { clientId: "c", clientSecret: "s" }, "r")).rejects.toThrow(/400$/);
  });
  it("lists channels, including brand channels", async () => {
    const ch = await listChannels(f(resp(200, { items: [{ id: "UC1", snippet: { title: "Gibson Baker", customUrl: "@gb", thumbnails: { default: { url: "u" } } } }] })), "t");
    expect(ch).toEqual([{ id: "UC1", title: "Gibson Baker", handle: "@gb", avatar: "u" }]);
  });
  it("empty account yields no channels", async () => expect(await listChannels(f(resp(200, {})), "t")).toEqual([]));
});

describe("pending connection cookie", () => {
  const k = randomBytes(32);
  const tok = { accessToken: "AT", refreshToken: "RT", expiresAt: new Date("2026-01-01T00:00:00Z"), scopes: ["s"] };
  it("round-trips and is opaque", () => {
    const sealed = sealPending(tok, [{ id: "UC1", title: "T" }], k);
    expect(sealed).not.toContain("AT"); 
    expect(openPending(sealed, k)?.channels[0]?.id).toBe("UC1");
  });
  it("rejects tampered or foreign-key values", () => {
    const sealed = sealPending(tok, [], k);
    expect(openPending(sealed, randomBytes(32))).toBeNull();
    expect(openPending("garbage", k)).toBeNull();
  });
});
