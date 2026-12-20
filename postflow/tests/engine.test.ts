import { describe, it, expect } from "vitest";
import { planJobs, shouldExecute, backoffMs, nextAction, rollupStatus, idempotencyKey } from "@/lib/scheduling/engine";
import { localToUtc, utcToLocal, greeting } from "@/lib/scheduling/time";
import { isOwner } from "@/lib/auth";
import { encryptToken, decryptToken } from "@/lib/crypto";
import { adapters } from "@/lib/platforms/registry";
import { randomBytes } from "node:crypto";

const media = { kind: "video" as const, mime: "video/mp4", bytes: 1 };
const when = new Date("2026-01-01T00:00:00Z");

describe("job planning", () => {
  it("creates one independent job per valid account and rejects bad ones individually", () => {
    const p = planJobs("p1", 1, when, [
      { accountId: "x1", platform: "x", authorized: true, draft: { caption: "hi", media: [] } },
      { accountId: "x2", platform: "x", authorized: true, draft: { caption: "a".repeat(300), media: [] } },
      { accountId: "yt", platform: "youtube", authorized: false, draft: { caption: "", title: "t", media: [media] } },
      { accountId: "x1", platform: "x", authorized: true, draft: { caption: "dup", media: [] } },
    ]);
    expect(p.jobs.map((j) => j.accountId)).toEqual(["x1"]);
    expect(p.rejected.map((r) => r.accountId).sort()).toEqual(["x2", "yt"]);
  });
  it("idempotency key is stable per post/version/account", () => {
    expect(idempotencyKey("p", 2, "a")).toBe("p:2:a");
  });
});

describe("worker guards", () => {
  const job = planJobs("p", 3, when, [{ accountId: "a", platform: "x", authorized: true, draft: { caption: "hi", media: [] } }]).jobs[0]!;
  const base = { postVersion: 3, postDeleted: false, postCanceled: false, alreadyPublishedKeys: new Set<string>() };
  it("runs a current job", () => expect(shouldExecute(job, base, false).run).toBe(true));
  it("blocks stale/deleted/canceled/duplicate/emergency", () => {
    expect(shouldExecute(job, { ...base, postVersion: 4 }, false).run).toBe(false);
    expect(shouldExecute(job, { ...base, postDeleted: true }, false).run).toBe(false);
    expect(shouldExecute(job, { ...base, postCanceled: true }, false).run).toBe(false);
    expect(shouldExecute(job, { ...base, alreadyPublishedKeys: new Set([job.idempotencyKey]) }, false).run).toBe(false);
    expect(shouldExecute(job, base, true).run).toBe(false);
  });
});

describe("failure handling", () => {
  it("never retries ambiguous failures blindly", () => expect(nextAction({ status: "ambiguous" }, 1)).toBe("reconcile"));
  it("retries retryable until max, then dead-letters", () => {
    expect(nextAction({ status: "failed", retryable: true }, 2)).toBe("retry");
    expect(nextAction({ status: "failed", retryable: true }, 5)).toBe("dead");
    expect(nextAction({ status: "failed", retryable: false }, 1)).toBe("dead");
  });
  it("backs off exponentially with a cap", () => {
    expect(backoffMs(1)).toBe(30_000); expect(backoffMs(2)).toBe(60_000); expect(backoffMs(30)).toBe(3_600_000);
  });
  it("rolls up partial publication", () => {
    expect(rollupStatus(["published", "failed"])).toBe("partially_published");
    expect(rollupStatus(["failed", "failed"])).toBe("failed");
    expect(rollupStatus(["published", "queued"])).toBe("publishing");
    expect(rollupStatus(["published", "published"])).toBe("published");
  });
});

describe("timezones", () => {
  it("converts local to UTC across DST", () => {
    expect(localToUtc("2026-01-15T09:00", "America/New_York").toISOString()).toBe("2026-01-15T14:00:00.000Z");
    expect(localToUtc("2026-07-15T09:00", "America/New_York").toISOString()).toBe("2026-07-15T13:00:00.000Z");
  });
  it("rejects nonexistent spring-forward time", () => expect(() => localToUtc("2026-03-08T02:30", "America/New_York")).toThrow());
  it("round-trips", () => expect(utcToLocal(localToUtc("2026-07-15T09:00", "America/New_York"), "America/New_York")).toBe("2026-07-15T09:00"));
  it("greets by configured zone", () => {
    const t = new Date("2026-01-01T03:00:00Z"); // 22:00 NY, 12:00 Tokyo
    expect(greeting(t, "America/New_York", "Gibson")).toBe("Good evening, Gibson");
    expect(greeting(t, "Asia/Tokyo", "Gibson")).toBe("Good afternoon, Gibson");
  });
});

describe("auth + crypto", () => {
  it("owner check fails closed", () => {
    expect(isOwner("a", "a")).toBe(true);
    expect(isOwner("a", "b")).toBe(false);
    expect(isOwner(undefined, "a")).toBe(false);
    expect(isOwner("a", undefined)).toBe(false);
    expect(isOwner("", "")).toBe(false);
  });
  it("encrypts round-trip and detects tampering", () => {
    const k = randomBytes(32);
    const enc = encryptToken("secret-token", k);
    expect(enc).not.toContain("secret");
    expect(decryptToken(enc, k)).toBe("secret-token");
    const bad = Buffer.from(enc, "base64"); bad[bad.length - 1]! ^= 1;
    expect(() => decryptToken(bad.toString("base64"), k)).toThrow();
  });
});

describe("platform validation + capabilities", () => {
  it("flags unsupported capabilities with a reason", () => {
    const c = adapters.tiktok.getCapabilities();
    expect(c.comments_reply.supported).toBe(false);
    expect(c.comments_reply.reason).toBeTruthy();
  });
  it("enforces TikTok privacy and YouTube title", () => {
    expect(adapters.tiktok.validatePost({ caption: "", media: [media] }).some((i) => i.field === "privacy")).toBe(true);
    expect(adapters.youtube.validatePost({ caption: "", media: [media] }).some((i) => i.field === "title")).toBe(true);
  });
});
