export type Platform = "instagram" | "tiktok" | "youtube" | "x";
export type Capability =
  | "publish_image" | "publish_video" | "publish_carousel" | "publish_story"
  | "native_schedule" | "analytics" | "comments_read" | "comments_reply" | "threads";

export interface CapabilityInfo { supported: boolean; reason?: string }
export type CapabilityMap = Record<Capability, CapabilityInfo>;

export interface MediaItem { kind: "image" | "video"; mime: string; bytes: number; width?: number; height?: number; durationSec?: number }
export interface Draft {
  caption: string; title?: string; description?: string; hashtags?: string[];
  media: MediaItem[]; privacy?: string; extras?: Record<string, unknown>;
}
export interface ValidationIssue { field: string; severity: "error" | "warning"; message: string }

export type PublishResult =
  | { status: "published"; remoteId: string; url?: string }
  | { status: "processing"; remoteId: string }
  | { status: "failed"; retryable: boolean; code: string; message: string }
  /** Request may or may not have reached the platform. Caller MUST reconcile, never blindly retry. */
  | { status: "ambiguous"; message: string };

/**
 * Common adapter contract. Methods a platform's official API cannot support are left
 * undefined; callers must check getCapabilities() first. Nothing here may fake success.
 */
export interface PlatformAdapter {
  readonly platform: Platform;
  getCapabilities(): CapabilityMap;
  validatePost(draft: Draft): ValidationIssue[];
  publishPost?(accountId: string, draft: Draft, idempotencyKey: string): Promise<PublishResult>;
  getPublishingStatus?(accountId: string, remoteId: string): Promise<PublishResult>;
  refreshAuthorization?(accountId: string): Promise<void>;
  getAnalytics?(accountId: string, range: { from: Date; to: Date }): Promise<unknown>;
  getComments?(accountId: string): Promise<unknown>;
  replyToComment?(accountId: string, commentId: string, text: string): Promise<void>;
}
