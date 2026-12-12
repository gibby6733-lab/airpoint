---
name: roblox-shorts
description: Produce faceless Roblox-inspired animated YouTube Shorts for the three-category channel (School Stories, Rich vs. Poor, Funny). Use for ideas, scoring, scripts, episode scaffolding, QC approval, publishing prep, and category analytics in roblox-shorts/.
---

# Roblox Shorts studio

Work in `roblox-shorts/`. Run everything with `python3 roblox-shorts/studio.py <cmd>`.
Read `roblox-shorts/docs/channel-bible.md` first if you haven't this session.

## Non-negotiables
- Every video belongs to one category: `school`, `richpoor`, `funny`.
- Vertical 9:16, ≥1080×1920, `short` = 20–60 s (default) or `story` = 60–180 s narrated (`new --format story`, see `docs/format-in-this-town.md`), hook inside 2 s, no intro, clear payoff, loop where natural.
- **One lead: Rey** (reference `art/rey-reference.jpg`, spec in `data/characters.json`): messy dark fringe, no glasses (removed by owner), white earbuds, light-grey tee with a black chest label (text "TAKE ME HOME" is a guess, owner hasn't confirmed), dark washed-grey jeans, no shoes, **always smiling by default** (frown only as a deliberate beat). Calm, kind, observant — he reacts to town chaos, he doesn't cause it. Never change his locked spec mid-series; make a v2 "makeover" episode instead.
- **Everyone else is a civilian** from the archetype kit in `characters.json` (rich kid, bully, gossip, teacher, cop, barista, grandma, delivery driver) with 2 randomized swatches. Civilians get names/sheets only after the promotion rule. Rey is a reusable 3D rig (`art3d/rig.js` `makeRey()`; renders in `art/rey-turnaround.png`, `art/rey-expressions.png`). Civilians are rigged too (`art3d/civilians.js`; sheet `art/cast-3d.png`). Re-render sheets with `cd roblox-shorts/art3d && node render.js cast|turnaround|expressions`. **Read `docs/rig-and-animation.md` before touching the rig or animation.**
- Setting: **every episode is a different-looking town.** Pick a theme + seed in `art3d/town.js` (`maple`, `seaside`, `autumn`, `night`, or add one); same street plan, new palette/lighting/layout. Details in `docs/rig-and-animation.md`.
- Original characters/worlds. Don't copy competitor scripts or use real Roblox users' avatars or usernames. Check `docs/channel-bible.md` → Policy guardrails before publish.
- **A finished render is not a finished video.** Approval requires `studio.py qc <id>` to print APPROVED (automated checks + all manual QC items true). Fix, re-render, re-run. Never tick manual items you haven't actually watched.
- Never claim analytics you can't see; numbers come from the user's YouTube Studio via `data/performance.csv`.
- One bad video never kills a category: report enforces ≥3 videos before judging and a 20% floor.

## Workflow
1. **Ideas:** `ideas --top 10`; add new with `add ...` (rejects near-duplicates). Greenlight ≥ 80 (`docs/scoring-rubric.md`). Score honestly: 3 = average.
2. **Scaffold:** `new RS-### --category <c> --title "..." --character <id> --hook-type <type>`.
3. **Script:** fill every section of `episodes/<id>/script.md` (title, hook, dialogue, scene table with camera/movement/expression/SFX, music, twist, loop). Read lines aloud; cut anything robotic. Time it: 20–60 s (~2.5 words/sec).
4. **Assets → animate → audio → render** to `episodes/<id>/final.mp4` (update with `status <id> animating|rendering|qc`). Log music/SFX sources in `credits.md`.
5. **QC:** watch twice (sound on, then muted, phone-size). Set items true in `qc.json` only when verified. Run `qc <id>`.
6. **Publish prep:** fill `publish.md` (title ≤ 60 chars, `#Shorts` + 3–5 tags, made-for-kids setting). `status <id> published`.
7. **Analytics (after 48 h):** add a row to `data/performance.csv`, run `report` (category mix, hook retention) and `dashboard`. Log style/lighting/rig tests in `data/experiments.csv`.

## Script quality bar
Characters talk like people (interruptions, short lines, personality-specific voice; Rey's catchphrase is used sparingly), not exposition. Every second advances story or joke. Funny = a beat every 1–2 s. Rich-vs-poor revenge must come from the antagonist's own choices and end with an emotional beat, not mere cruelty. Bullying stories end with accountability.

## When asked for "a new episode"
Pick the top-scoring unused idea (balance categories, avoid repeating the last hook type), scaffold it, write the full script, then stop and show it before any generation spend.

## Project state (update when it changes)
- **Approved by owner:** Rey's 3D design (no glasses, smile, v2 hair), the 8 civilians, and the motion test (`art/anim/rey-motion-test.mp4`: idle, walk, run, wave, jump+spin, double-take, laugh, shrug). Arms must stay attached to the shoulder in every pose.
- **RS-001 "In This Town Nobody Ever Gets Lost" is a draft ON HOLD.** The owner said "don't make the first story yet". Do not progress it until told.
- **Chosen story format:** funny "In this town…" mystery, short version 45–60 s, narrated, one-word-at-a-time captions (see `docs/format-in-this-town.md`). The reference video is for structure only; never reuse its story or monster.
- **Towns (v3):** layout now varies per seed (lake side, district order, street spacing), buildings can be individually moved with `buildTown(theme, seed, {editable:true})`, traffic/lights/pedestrians (sidewalks, signalised crosswalks, walking into doors)/Ferris wheel move via `town_sim.js`, a 12 s 1080×1920 flythrough exists (`art/anim/town-flythrough.mp4`), and five interior film sets exist (`town_interiors.js`: cafe, bakery, living room, classroom, hospital room; sets, not enterable buildings). `node art3d/qa_town.js <seeds> <themes>` is the automated check; run it after touching town code. Not yet reviewed by the owner. See `docs/rig-and-animation.md`.
- **Open:** confirm the chest-label text; the R6 rig has no elbows/knees (biggest known animation limitation); motion test is 720×1280 and the final must be ≥1080×1920; no audio/voice/music pipeline yet; no set/prop library beyond the test street.
- **Spend rule:** never use paid generation tools (Higgs, ElevenLabs, Boozeie, Flashloop) without quoting the cost and getting a go.

## Working agreements with the owner
- Show visuals (image or video via SendUserFile) before claiming something looks good, and view your own renders first; say what you did NOT check.
- Be honest about limitations; don't oversell.
- Commit on `claude/roblox-shorts-channel-system-jx7oxe`, push there only, no pull request unless asked. Don't chain commit/push after `| tail` (it hides failures); run tests first (`python3 -m unittest discover roblox-shorts/tests`).
