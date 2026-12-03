# Your Move Studio: automatic batch playbook

A scheduled task runs this playbook when the Buffer queue for **Your Move Studios** has run out.
Goal: make **10 new Shorts**, schedule them in Buffer, then book the next run.

## Ground rules
- Channel: YouTube **Your Move Studios**. Buffer org `69b9d4888dedaad224393c85`, channel id `6b0d5d498541f09ecbf4a87f`.
  Never post to any other channel (Fivestar 4L and fivestar54l are someone else's work).
- Timezone America/New_York. One Short a day at **6:00 PM**, starting the day after the last post already
  scheduled in Buffer for this channel (check with Buffer list_posts first; never double-book a day).
- Free Buffer plan holds **10 scheduled posts**. Schedule only as many as there are free slots.
- Every story is new: check `channel/shorts/scripts.json` and never repeat a hiding place or a fact.
- Facts must be real and checkable; give the source. Stories are fiction.
- Hashtags always include `#yourmovestudios`.
- No ElevenLabs credits: narration uses the free Kokoro voice (deep Onyx).

## What performs (from the channel's analytics)
"I hid in a specific strange place" titles win (Shark Tunnel, Snow Cave, T-Rex Skeleton, Maze, Meat Locker).
Bright single-colour scenes and covers win. Abstract concept titles flop. Keep the formula:
hook line, one real fact, a twist, end on a "Would you...?" question. About 90-100 words (33-38 s).

## Steps
1. **Setup the free voice** (fresh container):
   ```
   python3 -m venv /tmp/kvenv && . /tmp/kvenv/bin/activate && pip install -q kokoro-onnx soundfile
   mkdir -p /tmp/kokoro && cd /tmp/kokoro
   curl -sSL -o model.onnx https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/onnx/model.onnx
   curl -sSL -o am_onyx.bin https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/am_onyx.bin
   python -c "import numpy as np; np.savez('voices.npz', am_onyx=np.fromfile('am_onyx.bin',dtype=np.float32).reshape(-1,1,256))"
   ```
   Node canvas comes from the stickman skill at `/root/.claude/skills/directing-stickman-videos`
   (if missing, install it from https://github.com/kaomei/stickman-video-director and run its npm install).
2. **Write 10 scripts**: append to `channel/shorts/scripts.json` with the next numbers (`n`, `slug`, `place`,
   `title` starting "I Hid...", `fact`, `source`, `text`, `voice: "kokoro:am_onyx"`). Avoid abbreviations with
   periods (they break sentence timing). Last sentence is the "Would you...?" question.
3. **Voice**: `KOKORO_DIR=/tmp/kokoro python channel/longform/tools/voice_short.py <n...>` -> `channel/shorts/voice/shortNN.mp3`.
4. **Scenes**: add a new file `channel/shorts/engine/scenes_<letter>.cjs` (copy the style of `scenes_e.cjs`) and
   register it at the bottom of `scenes.cjs` like the others. Each scene: `hook`, `fact` (sentence index),
   `bed`, `thumbShot` (a valid shot index), `sfx`, `shots`. Text rules: keep labels out of y 190-610 on the fact
   shot and out of y 1340-1540 (captions) everywhere.
5. **QA before rendering**: make a contact sheet of every shot (see `sheet.cjs` pattern: draw each shot at lt=0.6
   into a grid) and look at it. Fix clipped figures, overlapping text, unreadable labels.
6. **Render** (3 in parallel): `node channel/shorts/engine/render.cjs <n> channel/shorts/voice/shortNN.mp3 <out>`,
   then `ffmpeg -i in.mp4 -c:v copy -af alimiter=limit=0.84 -c:a aac -b:a 192k -movflags +faststart out.mp4`.
   Check duration and loudness (about -13 to -14 LUFS) and look at a few frames.
7. **Covers**: add titles for the new numbers to `SHORT_TITLE` in `engine/thumbs.cjs`, run
   `node engine/thumbs.cjs ../thumbnails <n...>` from `channel/shorts/engine`, and look at them.
8. **Captions**: write `channel/shorts/UPLOAD-KIT-BATCH<k>.md` and `batch<k>-posts.json` (title "<title> #shorts",
   description with REAL FACT + source, "This story is fiction. The fact is real.", the question,
   "New Short every day on Your Move Studio.", hashtags `#yourmovestudios #shorts #survivalstory #zombieoutbreak
   #stickman #<topic> #survivaltips`, pinned comment "<question> 👇 Your move.").
9. **Host**: copy the final MP4s into `channel/shorts/publish/`, commit and push to this session's branch.
   Public link: `https://raw.githubusercontent.com/gibby6733-lab/airpoint/<branch>/channel/shorts/publish/<file>.mp4`
   (check it returns 200). Remove publish files whose post date has passed, to keep the repo small.
10. **Schedule in Buffer** (create_post): channelId above, `schedulingType: automatic`, `mode: customScheduled`,
    `dueAt` `YYYY-MM-DDT18:00:00-05:00`, `text` = description, asset `{video:{url, metadata:{title}}}`,
    metadata.youtube `{type: "short", title, categoryId: "1", privacy: "public", madeForKids: false,
    notifySubscribers: true}`. Confirm each returns `status: scheduled`.
11. **Book the next run**: create a one-time scheduled task (create_trigger, fresh session on fire, Buffer
    connector, push notification) for **7:30 PM America/New_York on the day the last post of this batch goes
    out**, with the same prompt this run received.
12. Commit everything and push.

## UPDATE (Dec 2026): what every new batch must follow
These rules replace anything above that conflicts with them.

**Length:** every Short is **15-30 seconds** (about 50-80 words). No long videos for now.

**Mix:** about half the batch is **"The Building"** comedy episodes (read `channel/comedy/THE-BUILDING.md`:
cast, voices, looks, places, episode ideas) and half are "I hid inside..." survival stories, all 15-30 s.
It is one shared world: the same outbreak.

**Voices (free, Kokoro only, no ElevenLabs):** dialogue goes through
`channel/longform/tools/voice_dialogue.py <episode.json> <out.mp3>` (see `channel/comedy/ep01-noise.json`).
- Lines are `[speaker, text, {"style": ..., "pause": s, "speed": x}]`. Styles: normal, fast, shout, whisper,
  nervous, smug, evil. Characters run slightly fast, gaps between speakers are a quick beat (0.16 s);
  add `"pause"` (0.3-0.7 s) only right before a punchline.
- It writes `.speakers.json` and `.timing.json`; put both paths in the scripts.json entry (`speakers`, `timing`)
  so captions and lip sync use the exact line timings.

**Look (engine already does these; use them):** bean heads, shoes, thick ink, outfits (`outfit: {tie, buttons,
glasses, hood, apron}`), contact shadows, squash/stretch (`squash`), walk-in entrances, lip shapes
(`talk: C.viseme(ctx, T)`), comedy faces (eyeroll, smug, fakesmile, sweatsmile, evilsmile), painted textures,
dust beams, rain on windows, TV glow, flickering bulbs, parallax layers (`look.cjs`), lighting moods per shot
(`mood: warm|cold|night|danger`), reaction zooms (`zooms`), freeze frame + record scratch (`freezes`),
comedy music bed (`bed: 'comedy'`), speaker-coloured captions (`speakers`, `capY` ~1700), seamless loop (`loop: true`).
Copy the patterns in `engine/scenes_building.cjs`.

**Every Short:** first second = the funniest image with the title on screen; one situation where each line
follows from the last; a sharp punchline (write 3 versions, keep the best); end with a comment-bait question
that makes people pick a side.

**Stay monetizable (no "mass-produced" content):** every episode is a new situation and a new joke, never a
reused plot, script or footage. Check `scripts.json` and THE-BUILDING.md episode list before writing; vary
places and characters. Recurring characters are good; copy-paste plots are not.

## UPDATE (Dec 2026, 2): The Building is rendered in 3D
Every Building episode uses the 3D engine: `channel/shorts/engine3d/README.md` (episode 1 = `episodes/103.cjs`).
Write the voice with voice_dialogue.py as before, add the scenes_building.cjs entry (hook, speakers, zooms,
freezes, sfx, VS ending), then write `engine3d/episodes/<n>.cjs` with one camera move per beat: crane/push in
the opening, orbit on a long line, crash push-in + kick on a shout, a cutaway that plants the punchline,
whip-pan on a reveal. Render `--stills` for every shot first and fix framing, then the full render
(~10 min each, run 2 at a time at most). Survival "I hid..." Shorts stay on the 2D engine for now.
