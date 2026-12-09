# Shorts Command Center

Content management + analytics + Studio Lab for YouTube animation Shorts. Zero npm dependencies (Node ≥ 22.5, built-in SQLite, ffmpeg/ffprobe for Studio Lab).

```bash
cd dashboard
npm start            # http://127.0.0.1:3000  (PORT / HOST env vars to change)
npm test             # 8 rule tests (Claude gating, append-only snapshots, secrets, honesty checks)
npm run import       # optional: load the 29 real Buffer posts pulled on Dec 9 (views/likes/comments)
```
First visit: create your login (10+ char password). Back up the `data/` folder (SQLite DB, encrypted-secret key, uploaded media). Set `DASH_SECRET` to supply your own encryption key instead of the generated `data/secret.key`.
It binds to localhost only. To use it from other devices put it behind HTTPS (e.g. a reverse proxy) — don't expose the raw port.

## Claude usage — manual buttons only
Only `lib/claude.js` talks to Anthropic, and it is reachable only from `POST /api/claude/<button>`, which requires `{confirm:true}` **and** a matching `X-Manual-Click` header, and the UI shows a confirm dialog first. There are no timers, no background jobs, no agents. Buttons: Generate Script, Polish post (optional, Publishing Center), Analyze Performance, Analyze Winning Videos, Generate Content Strategy, Analyze Video Quality (Studio Lab). Every call is logged (button, model, tokens from Anthropic's response, estimated cost from your own price settings). With no key set, everything else works.

## What is real and what is not verified
| Area | Status |
|---|---|
| SQLite storage, rankings, patterns, alerts, charts, calendar, comparisons, milestones | Built and tested on real data (29 Buffer posts) |
| Studio Lab: upload, ffprobe metadata, LUFS/true-peak, black/freeze detection, 9:16 checks, ffmpeg export, SSIM/PSNR comparison | Built and tested with the real 30 s Janitor render |
| Claude calls | Wired to `POST api.anthropic.com/v1/messages`; **not exercised here — no API key was available**. First press will reveal any issue; errors are shown, not hidden |
| **Buffer** (sync + scheduling) | **UNVERIFIED.** developers.buffer.com could not be reached from the build environment, so the GraphQL query/mutation shapes follow Buffer's MCP connector. Settings → "Save & test connection" reports Buffer's raw response. If the schema differs, only `lib/buffer.js` needs editing. Rescheduling by drag-and-drop changes the date in the dashboard only |
| **YouTube Data API** (views/likes/comments/length/subs) | Standard v3 endpoints; needs API key + channel ID; **not exercised live here** |
| **YouTube Analytics API** (retention, avg view duration, shares, subs gained) | Needs OAuth client + refresh token (Settings). Without it these metrics show **"unavailable"** — never guessed |

Not provided by Buffer (as far as the MCP connector exposes): retention, average view duration, subscriber conversion. They come only from the YouTube Analytics API.
Imported/synced snapshots are stamped with the time you sync, so the 24h/48h/7d/30d milestones fill in only from snapshots actually taken near those ages — sync regularly (e.g. daily) to build them. Missing milestones are shown as such.

## Honest analytics
Pattern comparisons use views per day for videos ≥3 days old; groups with n<3 are "insufficient", groups where one video holds >50% of views are "driven by one video"; nothing claims causation. A/B experiments only suggest a leader when ≥2 versions are published, each has a 7-day snapshot with ≥300 views, and one leads by ≥25% — and still caveat that it's one video per version.

## Studio Lab rules
Uploads are written read-only (`0444`) under unique names and never overwritten; exports and edits create new versions; removing a record never deletes a file. Previews, uploads, comparisons, checks and exports are plain code (ffmpeg). "Approve" requires the 13-item checklist to be ticked by you (or an explicit override).
