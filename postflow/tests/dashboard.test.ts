import { describe, it, expect } from "vitest";
import { postUrl } from "@/lib/platforms/urls";
import { loadDashboard } from "@/lib/dashboard";

describe("postUrl", () => {
  it("builds known URLs", () => { expect(postUrl("x", "123")).toBe("https://x.com/i/status/123"); expect(postUrl("youtube", "abc_-1")).toBe("https://youtu.be/abc_-1"); });
  it("returns null for unknown platforms, empty or suspicious ids", () => {
    expect(postUrl("tiktok", "1")).toBeNull(); expect(postUrl("x", null)).toBeNull();
    expect(postUrl("x", "1/../../evil")).toBeNull(); expect(postUrl("x", "javascript:alert(1)")).toBeNull();
  });
});

// Minimal fake of the Supabase query builder: records filters, returns canned results.
function fake(counts: Record<string, number>, rows: Record<string, unknown[]>, failCount = false) {
  const make = (table: string, head: boolean) => {
    const f: string[] = [];
    const q: any = { // eslint-disable-line @typescript-eslint/no-explicit-any
      eq: (c: string, v: string) => (f.push(`${c}=${v}`), q), in: (c: string, v: string[]) => (f.push(`${c} in ${v.join("|")}`), q),
      gte: (c: string) => (f.push(`${c}>=`), q), order: () => q, limit: () => q,
      then: (res: (v: unknown) => void) => res(head ? { count: failCount ? null : (counts[f.join(",")] ?? 0), error: failCount ? { message: "x" } : null } : { data: rows[`${table}:${f.join(",")}`] ?? rows[table] ?? [] }),
    };
    return q;
  };
  return { from: (t: string) => ({ select: (_c: string, o?: { head?: boolean }) => make(t, !!o?.head) }) } as never;
}
describe("loadDashboard", () => {
  it("maps real counts and rows, no invented data", async () => {
    const d = await loadDashboard(fake({ "status=queued": 3, "status=published,updated_at>=": 7, "status in dead|failed": 2, "status=needs_reconcile": 1 }, { social_accounts: [{ id: "a", platform: "x", username: "u", display_name: "U", status: "connected" }] }));
    expect(d.counts).toEqual({ scheduled: 3, published30d: 7, failed: 2, attention: 1 });
    expect(d.accounts).toHaveLength(1); expect(d.upcoming).toEqual([]);
  });
  it("empty database yields zeros", async () => { expect((await loadDashboard(fake({}, {}))).counts).toEqual({ scheduled: 0, published30d: 0, failed: 0, attention: 0 }); });
  it("throws instead of showing zeros when a query fails", async () => { await expect(loadDashboard(fake({}, {}, true))).rejects.toThrow(); });
});
