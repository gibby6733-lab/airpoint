import { describe, it, expect, vi } from "vitest";
import { challengeFor, buildAuthUrl, exchangeCode, refreshTokens, newPkce } from "@/lib/platforms/x/oauth";
import { createTweet, findRecentTweet } from "@/lib/platforms/x/api";
import { runJob, type JobRow, type RunnerDeps } from "@/lib/scheduling/runner";
import { adapters, canPublishAutomatically } from "@/lib/platforms/registry";

const resp = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
const f = (r: Response | Error) => vi.fn(async () => { if (r instanceof Error) throw r; return r; }) as unknown as typeof fetch;

describe("X OAuth", () => {
  it("matches the RFC 7636 PKCE test vector", () => {
    expect(challengeFor("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });
  it("generates unique state and verifier", () => { expect(newPkce().state).not.toBe(newPkce().state); });
  it("builds an S256 auth URL without media scope", () => {
    const u = new URL(buildAuthUrl({ clientId: "c", redirectUri: "https://a/cb", state: "s", challenge: "ch" }));
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    expect(u.searchParams.get("scope")).toContain("offline.access");
    expect(u.searchParams.get("scope")).not.toContain("media");
  });
  it("exchanges a code and computes expiry", async () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const t = await exchangeCode(f(resp(200, { access_token: "a", refresh_token: "r", expires_in: 7200, scope: "tweet.read tweet.write" })), { clientId: "c", clientSecret: "s", redirectUri: "u" }, "code", "ver", now);
    expect(t.expiresAt.toISOString()).toBe("2026-01-01T02:00:00.000Z");
    expect(t.refreshToken).toBe("r");
  });
  it("error never leaks the response body", async () => {
    await expect(refreshTokens(f(resp(400, { error: "secret-leak" })), { clientId: "c", clientSecret: "s" }, "r")).rejects.toThrow(/400$/);
  });
});

describe("createTweet classification", () => {
  it("published on 201", async () => expect(await createTweet(f(resp(201, { data: { id: "9" } })), "t", "hi")).toEqual({ status: "published", remoteId: "9" }));
  it("401 => unauthorized (safe to refresh)", async () => expect((await createTweet(f(resp(401)), "t", "hi")).status).toBe("unauthorized"));
  it("429 => retryable failure", async () => expect(await createTweet(f(resp(429)), "t", "hi")).toMatchObject({ status: "failed", retryable: true }));
  it("5xx => ambiguous, not retryable failure", async () => expect((await createTweet(f(resp(503)), "t", "hi")).status).toBe("ambiguous"));
  it("network error => ambiguous", async () => expect((await createTweet(f(new Error("boom")), "t", "hi")).status).toBe("ambiguous"));
  it("201 without id => ambiguous", async () => expect((await createTweet(f(resp(201, {})), "t", "hi")).status).toBe("ambiguous"));
  it("403 duplicate => permanent failure", async () => {
    const r = await createTweet(f(new Response("Duplicate content", { status: 403 })), "t", "hi");
    expect(r).toMatchObject({ status: "failed", retryable: false, code: "duplicate" });
  });
});

describe("reconcile lookup", () => {
  it("finds matching text", async () => expect(await findRecentTweet(f(resp(200, { data: [{ id: "1", text: "x" }, { id: "2", text: "hi" }] })), "t", "u", "hi", new Date())).toBe("2"));
  it("returns null when absent", async () => expect(await findRecentTweet(f(resp(200, {})), "t", "u", "hi", new Date())).toBeNull());
  it("throws when it cannot tell", async () => { await expect(findRecentTweet(f(resp(500)), "t", "u", "hi", new Date())).rejects.toThrow(); });
});

function harness(over: Partial<RunnerDeps> = {}, state: Partial<Awaited<ReturnType<RunnerDeps["loadState"]>>> = {}) {
  const saves: unknown[] = [];
  const deps: RunnerDeps = {
    now: () => new Date("2026-01-01T00:00:00Z"),
    loadState: async () => ({ postVersion: 1, postDeleted: false, postCanceled: false, alreadyPublishedKeys: new Set(), emergencyStop: false, ...state }),
    publish: vi.fn(async () => ({ status: "published", remoteId: "r1" } as const)),
    reconcile: vi.fn(async () => null),
    save: async (_j, u) => { saves.push(u); },
    ...over,
  };
  return { deps, saves };
}
const job: JobRow = { id: "j", post_id: "p", post_version: 1, account_id: "a", idempotency_key: "p:1:a", status: "locked", attempts: 0 };

describe("runJob", () => {
  it("publishes a healthy job", async () => { const h = harness(); expect(await runJob(job, h.deps)).toBe("published"); expect(h.deps.publish).toHaveBeenCalledOnce(); });
  it("does not publish an edited post", async () => { const h = harness({}, { postVersion: 2 }); expect(await runJob(job, h.deps)).toBe("canceled"); expect(h.deps.publish).not.toHaveBeenCalled(); });
  it("emergency stop releases the job unpublished", async () => { const h = harness({}, { emergencyStop: true }); expect(await runJob(job, h.deps)).toBe("released"); expect(h.deps.publish).not.toHaveBeenCalled(); });
  it("ambiguous result goes to reconcile, never retried", async () => {
    const h = harness({ publish: vi.fn(async () => ({ status: "ambiguous", message: "?" } as const)) });
    expect(await runJob(job, h.deps)).toBe("needs_reconcile");
    expect(h.deps.publish).toHaveBeenCalledOnce();
  });
  it("retryable failure requeues with backoff", async () => {
    const h = harness({ publish: vi.fn(async () => ({ status: "failed", retryable: true, code: "rate_limited", message: "m" } as const)) });
    expect(await runJob(job, h.deps)).toBe("queued");
    expect((h.saves[0] as { runAt: Date }).runAt.toISOString()).toBe("2026-01-01T00:00:30.000Z");
  });
  it("permanent failure dead-letters", async () => {
    const h = harness({ publish: vi.fn(async () => ({ status: "failed", retryable: false, code: "x", message: "m" } as const)) });
    expect(await runJob(job, h.deps)).toBe("dead");
  });
  it("reconcile finding the post marks it published without re-publishing", async () => {
    const h = harness({ reconcile: vi.fn(async () => "remote9") });
    expect(await runJob({ ...job, status: "needs_reconcile" }, h.deps)).toBe("published");
    expect(h.deps.publish).not.toHaveBeenCalled();
  });
  it("reconcile that cannot determine state does NOT publish", async () => {
    const h = harness({ reconcile: vi.fn(async () => { throw new Error("api down"); }) });
    expect(await runJob({ ...job, status: "needs_reconcile" }, h.deps)).toBe("needs_reconcile");
    expect(h.deps.publish).not.toHaveBeenCalled();
  });
  it("reconcile confirming absence allows publishing", async () => {
    const h = harness();
    expect(await runJob({ ...job, status: "needs_reconcile" }, h.deps)).toBe("published");
    expect(h.deps.publish).toHaveBeenCalledOnce();
  });
});

describe("X adapter honesty", () => {
  it("publishes automatically but media is disabled", () => {
    expect(canPublishAutomatically("x")).toBe(true);
    expect(canPublishAutomatically("instagram")).toBe(false);
    expect(adapters.x.getCapabilities().publish_image.supported).toBe(false);
    expect(adapters.x.validatePost({ caption: "hi", media: [{ kind: "image", mime: "image/png", bytes: 1 }] }).length).toBeGreaterThan(0);
  });
});
