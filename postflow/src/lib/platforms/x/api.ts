import { X } from "./config";
import type { Fetch } from "./oauth";
import type { PublishResult } from "../types";

const hdr = (t: string) => ({ authorization: `Bearer ${t}`, "content-type": "application/json" });

export async function getMe(f: Fetch, token: string) {
  const res = await f(`${X.apiBase}/users/me?user.fields=profile_image_url,username,name`, { headers: hdr(token), signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`X users/me returned ${res.status}`);
  return ((await res.json()) as { data: { id: string; username: string; name: string; profile_image_url?: string } }).data;
}

/** Classify a response from POST /tweets. 5xx/timeouts are AMBIGUOUS (the tweet may exist), never blindly retried. */
export async function createTweet(f: Fetch, token: string, text: string): Promise<PublishResult | { status: "unauthorized" }> {
  let res: Response;
  try {
    res = await f(`${X.apiBase}/tweets`, { method: "POST", headers: hdr(token), body: JSON.stringify({ text }), signal: AbortSignal.timeout(20_000) });
  } catch {
    return { status: "ambiguous", message: "Network error or timeout while posting; remote state unknown." };
  }
  if (res.status === 201 || res.status === 200) {
    const j = (await res.json()) as { data?: { id?: string } };
    return j.data?.id ? { status: "published", remoteId: j.data.id } : { status: "ambiguous", message: "Success response without a post id." };
  }
  if (res.status === 401) return { status: "unauthorized" }; // rejected before processing: safe to refresh + retry
  if (res.status === 429) return { status: "failed", retryable: true, code: "rate_limited", message: "X rate limit reached." };
  if (res.status >= 500) return { status: "ambiguous", message: `X returned ${res.status}; the post may or may not exist.` };
  const detail = await res.text().then((t) => t.slice(0, 200)).catch(() => "");
  const dup = res.status === 403 && /duplicate/i.test(detail);
  return { status: "failed", retryable: false, code: dup ? "duplicate" : `http_${res.status}`, message: dup ? "X rejected this as duplicate content." : `X rejected the post (${res.status}).` };
}

/** Reconcile an ambiguous publish: look for a recent post by this user with identical text. */
export async function findRecentTweet(f: Fetch, token: string, userId: string, text: string, since: Date): Promise<string | null> {
  const url = `${X.apiBase}/users/${userId}/tweets?max_results=10&tweet.fields=created_at&start_time=${encodeURIComponent(since.toISOString())}`;
  const res = await f(url, { headers: hdr(token), signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`X reconcile lookup returned ${res.status}`);
  const j = (await res.json()) as { data?: { id: string; text: string }[] };
  return j.data?.find((t) => t.text === text)?.id ?? null;
}
