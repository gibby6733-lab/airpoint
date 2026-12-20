import { describe, it, expect } from "vitest";
import { cancelUpdate, retryUpdate } from "@/lib/scheduling/transitions";

const now = new Date("2026-01-01T00:00:00Z");
describe("retry", () => {
  it("routes attempted failures through reconcile, never straight to publish", () => {
    expect(retryUpdate("dead", 3, now)?.status).toBe("needs_reconcile");
    expect(retryUpdate("needs_reconcile", 1, now)?.status).toBe("needs_reconcile");
  });
  it("a never-attempted failed job can queue directly", () => expect(retryUpdate("failed", 0, now)?.status).toBe("queued"));
  it("resets attempts, clears error and lock", () => {
    expect(retryUpdate("dead", 5, now)).toMatchObject({ attempts: 0, last_error: null, locked_by: null, locked_until: null, run_at: now.toISOString() });
  });
  it("refuses published, canceled, queued and in-flight jobs", () => {
    for (const s of ["published", "canceled", "queued", "locked", "publishing"]) expect(retryUpdate(s, 1, now)).toBeNull();
  });
});
describe("cancel", () => {
  it("only queued jobs", () => {
    expect(cancelUpdate("queued")?.status).toBe("canceled");
    for (const s of ["locked", "publishing", "needs_reconcile", "published", "dead", "canceled"]) expect(cancelUpdate(s)).toBeNull();
  });
});
