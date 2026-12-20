/** Public URL of a published post, or null where the URL shape isn't known. Never guess. */
export function postUrl(platform: string, remoteId: string | null | undefined): string | null {
  if (!remoteId || !/^[A-Za-z0-9_-]+$/.test(remoteId)) return null; // ids are opaque tokens; refuse anything odd
  if (platform === "x") return `https://x.com/i/status/${remoteId}`;
  if (platform === "youtube") return `https://youtu.be/${remoteId}`;
  return null;
}
