import type { Capability, CapabilityMap, Draft, Platform, PlatformAdapter, ValidationIssue } from "./types";

const ALL: Capability[] = ["publish_image","publish_video","publish_carousel","publish_story","native_schedule","analytics","comments_read","comments_reply","threads"];
function caps(on: Capability[], why: Partial<Record<Capability, string>> = {}): CapabilityMap {
  return Object.fromEntries(ALL.map((c) => [c, on.includes(c) ? { supported: true } : { supported: false, reason: why[c] ?? "Not available through the official API." }])) as CapabilityMap;
}
const count = (d: Draft) => d.caption.length + (d.hashtags?.join(" ").length ?? 0);
const err = (field: string, message: string): ValidationIssue => ({ field, severity: "error", message });

// NOTE: limits below must be re-verified against current official docs before go-live.
// publishPost is intentionally NOT implemented until each integration is wired to its real API.
export const adapters: Record<Platform, PlatformAdapter> = {
  x: {
    platform: "x",
    getCapabilities: () => caps(["analytics","comments_read","comments_reply"], { publish_image: "Media upload to X is not enabled in PostFlow yet.", publish_video: "Media upload to X is not enabled in PostFlow yet.", threads: "Threads are not built yet.", native_schedule: "X API has no native scheduling; PostFlow schedules server-side." }),
    validatePost(d) {
      const i: ValidationIssue[] = [];
      if (count(d) > 280) i.push(err("caption", `Over 280 characters (${count(d)}).`));
      if (!d.caption.trim()) i.push(err("caption", "Post needs text."));
      if (d.media.length > 0) i.push(err("media", "Media posting to X is not enabled yet."));
      if (d.media.filter((m) => m.kind === "image").length > 4) i.push(err("media", "Max 4 images per post."));
      return i;
    },
  },
  instagram: {
    platform: "instagram",
    getCapabilities: () => caps(["publish_image","publish_video","publish_carousel","analytics","comments_read","comments_reply"], { publish_story: "Story publishing depends on account type and API access.", native_schedule: "Publishing is triggered by PostFlow." }),
    validatePost(d) {
      const i: ValidationIssue[] = [];
      if (d.media.length === 0) i.push(err("media", "Instagram requires at least one image or video."));
      if (d.media.length > 10) i.push(err("media", "Carousels allow up to 10 items."));
      if (d.caption.length > 2200) i.push(err("caption", "Caption over 2,200 characters."));
      if ((d.hashtags?.length ?? 0) > 30) i.push(err("hashtags", "Max 30 hashtags."));
      return i;
    },
  },
  tiktok: {
    platform: "tiktok",
    getCapabilities: () => caps(["publish_video","analytics"], { comments_read: "Not supported by the Content Posting API.", comments_reply: "Not supported by the Content Posting API." }),
    validatePost(d) {
      const i: ValidationIssue[] = [];
      if (!d.media.some((m) => m.kind === "video")) i.push(err("media", "TikTok publishing here requires a video."));
      if (!d.privacy) i.push(err("privacy", "Choose a privacy level (required by TikTok)."));
      if (d.caption.length > 2200) i.push(err("caption", "Caption over 2,200 characters."));
      return i;
    },
  },
  youtube: {
    platform: "youtube",
    getCapabilities: () => caps(["publish_video","native_schedule","analytics","comments_read","comments_reply"]),
    validatePost(d) {
      const i: ValidationIssue[] = [];
      if (!d.title?.trim()) i.push(err("title", "YouTube requires a title."));
      if ((d.title?.length ?? 0) > 100) i.push(err("title", "Title over 100 characters."));
      if (!d.media.some((m) => m.kind === "video")) i.push(err("media", "YouTube requires a video."));
      if ((d.description?.length ?? 0) > 5000) i.push(err("description", "Description over 5,000 characters."));
      return i;
    },
  },
};

// Platforms with a real, wired publish path (see lib/scheduling/worker.ts). Text-only for X for now.
const AUTO_PUBLISH: ReadonlySet<Platform> = new Set<Platform>(["x"]);
export function canPublishAutomatically(p: Platform): boolean { return AUTO_PUBLISH.has(p); }
