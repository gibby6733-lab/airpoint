# AI Animation Studio

A standalone Node 22 server: 7 cooperating agents (Director, Script, Character, Animation,
Environment, QC, Editing & Rendering), a versioned file store, a skill library, automated QC,
and a headless-Chromium + ffmpeg render pipeline that exports an MP4 and editable project files.

It needs a long-running host with ffmpeg and Chromium. It is NOT deployable on Vercel serverless
(the AirPoint Next.js site stays on Vercel separately).

## Run
    cd studio
    npm install
    npx playwright install chromium
    node server.mjs          # http://localhost:4100  (PORT, HOST, STUDIO_DATA env vars)
    npm test                 # fixture pipeline + QC test

## Model provider (Settings page)
- `anthropic`: set `ANTHROPIC_API_KEY` (optional `ANTHROPIC_BASE_URL`)
- `claude-cli`: uses the local `claude` CLI
- `auto`: API key if present, otherwise the CLI
If neither is available, starting a project fails with a clear error.

## Limitations
- Rendering is a procedural 2D blocky-character engine ("Stagehand"), not 3D or AI video.
- No audio or voice; dialogue is burned-in subtitles.
- Reference images in skills are stored but agents cannot view them.
- Each agent call costs model usage (the full 3-scene test project cost about $1.2).
- Agent progress is turn-based unless the agent reports it.
