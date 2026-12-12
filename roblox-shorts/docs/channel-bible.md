# Channel Bible

## Vision
Faceless, character-driven Roblox-inspired animation. No presenters, no commentary — characters, animation,
sound and editing carry every video. Goal: a recognizable brand, viral Shorts, then monetization.

## Category 1 — Roblox School Stories (`school`)
Popular vs. unpopular, crushes, friendship breakups, exposed bullies, new students, funny teachers,
secrets/rumors/betrayals. **Objective:** emotional investment, "wait, what happens next?" Series-friendly.

## Category 2 — Rich vs. Poor Roblox Stories (`richpoor`)
Humiliation → reversal, poor kid becomes rich, betrayal by a rich best friend, secret wealthy family,
judged by appearance, unexpected kindness, revenge with a satisfying ending.
**Objective:** viewers *feel* something and stay for the payoff.
Rule: the "rich" characters get their comeuppance through their own choices — keep it cathartic, never cruel for its own sake.

## Category 3 — Funny Roblox Animations (`funny`)
Chaotic arguments, fails, misunderstandings, weird characters, embarrassing moments, comedy twists.
**Objective:** replay + share. Fastest pacing of the three (a beat every 1–2 seconds).

## Content management rules
1. Every video is assigned to one category (`school`, `richpoor`, `funny`).
2. Keep generating new ideas in all three. 3. Never be repetitive: `studio.py ideas` flags hook overlap.
4. Test hooks, characters, storylines and endings (log `hook_type` in performance.csv).
5. Track each category separately. 6. Compare views, retention, shares, subscribers.
7. Let analytics shift production share — but 8. never abandon a category on one video
(`studio.py report` needs ≥3 videos per category and enforces a 20% floor).
9. Promote characters/storylines that perform into recurring series. 10. Everything is built for Shorts.

## Format (non-negotiable)
- Vertical 9:16, **1080×1920 minimum**, 20–60 s, hook in the first 1–2 s, no intros/logos/"hey guys".
- Clear beginning → middle → payoff. Every second earns its place. Where natural, last frame flows into first frame (seamless loop).
- Captions burned in (most Shorts are watched muted); dialogue still mixed clearly.
- Retention beats visual complexity: a simple scene with a great beat beats a gorgeous slow one.

## Animation quality bar
Consistent character designs (`data/characters.json` is the source of truth) · smooth locomotion ·
accurate lip-sync · readable facial expressions · correct proportions · believable physics for the blocky style ·
detailed environments · coherent lighting/shadows · smooth camera · clean transitions · **no unfinished scenes**.
Forbidden: missing body parts, distorted faces, broken rigs, floating objects, T-poses, clipping through walls.

## Writing voice
Natural, conversational, Roblox-audience slang used sparingly (it dates fast). Short lines, interruptions,
people talking over each other. Read every line aloud — if it sounds like an AI wrote it, rewrite it.

## Policy guardrails (check before publishing)
- **Original characters and worlds.** "Roblox-inspired" blocky style, our own avatars — don't ship Roblox logos/branding as ours,
  don't copy competitors' scripts, characters or thumbnails, and don't use real Roblox users' avatars/usernames.
- **Audience:** this content will likely be "made for kids" in YouTube's eyes — set it correctly in Studio (it disables comments/personalized ads;
  that's expected). Keep content free of real-world violence, sexual themes, hate or harassment; bullying stories must resolve with accountability.
- **Music/SFX:** only licensed, royalty-free or generated audio; keep the license/source in `episodes/<id>/credits.md`.
- **AI disclosure:** if any realistic synthetic audio/visuals are used, follow YouTube's current altered/synthetic-content disclosure rules.
- Verify current YouTube and Roblox policies yourself; they change.
