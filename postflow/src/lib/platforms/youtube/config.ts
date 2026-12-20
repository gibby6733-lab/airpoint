// VERIFY against current Google/YouTube docs before go-live (written from memory; docs not reachable from build sandbox).
export const YT = {
  authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
  tokenUrl: "https://oauth2.googleapis.com/token",
  channelsUrl: "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true&maxResults=50",
  // Least privilege for connect + upload + analytics. Add youtube.force-ssl later when comments/replies are built.
  scopes: [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/yt-analytics.readonly",
  ],
} as const;
