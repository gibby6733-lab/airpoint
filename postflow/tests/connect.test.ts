import { describe, it, expect, vi } from "vitest";
import { randomBytes } from "node:crypto";
import { sealPending, openPending, isConnectPlatform } from "@/lib/connect/pending";
import { buildAuthUrl as yt, exchangeCode, refreshAccess, listChannels } from "@/lib/platforms/youtube/oauth";
import { buildAuthUrl as ig, completeInstagram } from "@/lib/platforms/instagram/oauth";
import { buildAuthUrl as tt, completeTikTok } from "@/lib/platforms/tiktok/oauth";

const J = (s: number, b: unknown = {}) => new Response(JSON.stringify(b), { status: s });
const seq = (...r: Response[]) => { const q = [...r]; return vi.fn(async () => q.shift()!) as unknown as typeof fetch; };

describe("pending connection cookie", () => {
  const k = randomBytes(32), tok = { accessToken: "plaintext-access-token-xyz", refreshToken: "plaintext-refresh-token-xyz", expiresAt: new Date("2026-01-01T00:00:00Z"), scopes: ["s"] };
  it("round-trips and is opaque", () => {
    const v = sealPending("youtube", tok, [{ id: "UC1", title: "T" }], k);
    expect(v).not.toContain("plaintext"); expect(Buffer.from(v, "base64").toString("latin1")).not.toContain("plaintext");
    expect(openPending("youtube", v, k)?.candidates[0]?.id).toBe("UC1");
  });
  it("rejects wrong platform, tampering and foreign key", () => {
    const v = sealPending("youtube", tok, [], k);
    expect(openPending("tiktok", v, k)).toBeNull();
    expect(openPending("youtube", v, randomBytes(32))).toBeNull();
    expect(openPending("youtube", "garbage", k)).toBeNull();
  });
  it("validates platform names", () => { expect(isConnectPlatform("x")).toBe(true); expect(isConnectPlatform("../etc")).toBe(false); });
});

describe("YouTube", () => {
  it("asks for offline access, account picker, PKCE; not the full-account scope", () => {
    const u = new URL(yt({ clientId: "c", redirectUri: "https://a/cb", state: "s", challenge: "ch" }));
    expect(u.searchParams.get("access_type")).toBe("offline");
    expect(u.searchParams.get("prompt")).toContain("select_account");
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    expect(u.searchParams.get("scope")).toContain("youtube.upload");
    expect(u.searchParams.get("scope")).not.toMatch(/auth\/youtube(\s|$)/);
  });
  it("parses tokens and hides error bodies", async () => {
    const t = await exchangeCode(seq(J(200, { access_token: "a", refresh_token: "r", expires_in: 3600, scope: "x y" })), { clientId: "c", clientSecret: "s", redirectUri: "u" }, "c", "v", new Date("2026-01-01T00:00:00Z"));
    expect(t.expiresAt.toISOString()).toBe("2026-01-01T01:00:00.000Z");
    await expect(refreshAccess(seq(J(400, { error: "leak" })), { clientId: "c", clientSecret: "s" }, "r")).rejects.toThrow(/400$/);
  });
  it("lists channels", async () => {
    expect(await listChannels(seq(J(200, { items: [{ id: "UC1", snippet: { title: "G", customUrl: "@g" } }] })), "t")).toEqual([{ id: "UC1", title: "G", handle: "@g", avatar: undefined }]);
    expect(await listChannels(seq(J(200, {})), "t")).toEqual([]);
  });
});

describe("Instagram", () => {
  it("builds URL with state and publish scope", () => {
    const u = new URL(ig({ clientId: "c", redirectUri: "https://a/cb", state: "s" }));
    expect(u.searchParams.get("state")).toBe("s"); expect(u.searchParams.get("scope")).toContain("content_publish");
  });
  it("exchanges short->long token and loads profile, stripping '#_'", async () => {
    const f = seq(J(200, { access_token: "short" }), J(200, { access_token: "long", expires_in: 5184000 }), J(200, { user_id: "17", username: "gib", name: "Gib" }));
    const r = await completeInstagram(f, { clientId: "c", clientSecret: "s", redirectUri: "u" }, "CODE#_", new Date("2026-01-01T00:00:00Z"));
    expect(r.tokens.accessToken).toBe("long"); expect(r.tokens.refreshToken).toBeUndefined();
    expect(r.candidates[0]).toMatchObject({ id: "17", handle: "@gib" });
    const firstBody = String((f as unknown as { mock: { calls: [string, { body: string }][] } }).mock.calls[0]![1].body);
    expect(firstBody).toContain("code=CODE") ; expect(firstBody).not.toContain("%23");
  });
  it("fails closed on API error", async () => { await expect(completeInstagram(seq(J(400)), { clientId: "c", clientSecret: "s", redirectUri: "u" }, "c")).rejects.toThrow(); });
});

describe("TikTok", () => {
  it("builds URL", () => { const u = new URL(tt({ clientKey: "k", redirectUri: "https://a/cb", state: "s" })); expect(u.searchParams.get("client_key")).toBe("k"); expect(u.searchParams.get("scope")).toContain("video.publish"); });
  it("completes with profile", async () => {
    const r = await completeTikTok(seq(J(200, { access_token: "a", refresh_token: "r", expires_in: 86400, open_id: "oid", scope: "user.info.basic,video.publish" }), J(200, { data: { user: { open_id: "oid", display_name: "Gib" } } })), { clientKey: "k", clientSecret: "s", redirectUri: "u" }, "c");
    expect(r.candidates[0]).toMatchObject({ id: "oid", title: "Gib" }); expect(r.tokens.scopes).toContain("video.publish");
  });
  it("treats 200 with error body as failure", async () => {
    await expect(completeTikTok(seq(J(200, { error: "invalid_grant" })), { clientKey: "k", clientSecret: "s", redirectUri: "u" }, "c")).rejects.toThrow(/incomplete/);
  });
});
