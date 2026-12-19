# Master prompt: WORLD'S MOST WANTED long-form video
Paste this to start a new episode. Replace [CRIMINAL].

---
Use the dark-explainer skill to make Case File #[NN]: [CRIMINAL], for the Underground Theory channel (niche: WORLD'S MOST WANTED).

FORMAT
- Long-form YouTube, 1920x1080, 10 to 12 minutes (about 1,700 words at 165 words per minute).
- Second person, present tense: the viewer IS the fugitive. Never "in this video", "let's dive in", or a recap.
- The title must contain [CRIMINAL]'s name and must NOT use the "Why You'd Never Want To..." format. Vary the format each episode (statement, question, "how X was found", numbers).
- Free to make: NO ElevenLabs or any paid tool. Free voice only. Visuals drawn by code, no AI images, no real likenesses.

STEPS (stop at each gate for my approval)
1. Facts: facts.md, 25 to 40 rows `claim | number | source link | measured/estimated/disputed`. Open every source yourself. Use only reachable hosts (aetv.com, cnn.com, boston.com, cbsnews.com, fbi/justice/dea pages are blocked). Mark disputed items and say so in the script.
2. Script (beats): hook with a date and place -> who you are -> the hunt -> a choice with three options A/B/C -> the turning point -> the honest ending. A question or reversal every 60 to 90 seconds. One dry joke per 60 to 90 seconds, never near a real death. Every number must be a row in facts.md. End with the A/B/C question for the comments.
3. Narration and word timing (free path), then word-aligned words.js.
4. Scene list: one scene per thing the narrator says, 4 to 10 seconds, about 130 to 170 scenes. Show the thing, don't write out the sentence. Something moves in every scene. Change the kind of picture every 2 to 3 scenes.
5. Look: noir documentary. Dark navy palette (#0d1520 bg, #efe8d8 ink, #e5483c danger, #ffc857 numbers), rim-lit silhouettes with cast shadows, light beams, rain, fog, wet reflections, map with radar sweep, shaded characters with faces, per-scene camera push and drift, cut flash, vignette, burned-in word-highlight captions (gold active word), lower-thirds for each name/date, sparse sound design (drone, heartbeat, impacts only on big moments).
6. Add-ons: 3 s case-file bumper "WORLD'S MOST WANTED, CASE FILE #NN", 10 s end card with two empty slots for YouTube end-screen elements, 3 s thumbnail card first.
7. Check: contact sheets, fix text over figures, cut-off text, repeated layouts, dark figures. Render a 15 second preview and wait for my approval BEFORE the full render.
8. Package: tools/chapters.py (validated against the final file), tools/postkit.py (title options, description, tags, pinned comment, with [CRIMINAL]'s name), thumbnail from a rendered frame.
9. Shorts: tools/shorts916.py makes three full-screen 9:16 Shorts. Clips start and end between words, text fits the frame, [CRIMINAL]'s name on top. Buffer is for Shorts only, one per day.

RULES
- Do not publish or schedule anything without my go. Long videos are scheduled by me in YouTube Studio.
- Treat my personal info as private. Commit and push to the working branch. No pull request unless I ask.
---
