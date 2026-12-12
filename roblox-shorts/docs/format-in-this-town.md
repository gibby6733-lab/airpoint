# Format: "In this town…" narrated story (`--format story`)

Reverse-engineered from a reference Short the owner supplied (structure only; its story, monster and characters are
someone else's and are **not** reused). Findings come from ffprobe/ffmpeg and frame review; there was no audio transcript,
so story beats below are inferred from captions and visuals.

## Measured
| Property | Reference | Our `story` profile |
|---|---|---|
| Length | 2:48 (168 s) | 60–180 s (QC enforces) |
| Frame | 1080×1920 @ 60 fps | ≥1080×1920, 30 or 60 fps |
| Cuts | ~130 → one every ~1.2 s | target ≤ 2 s per shot, never > 4 s static |
| Loudness | −14.7 LUFS | −16…−12 LUFS (gate) |
| Voice | single narrator voiceover, no on-screen dialogue | one consistent narrator voice |
| Captions | one word at a time, centered lower-middle, white bold + black outline, key words/names highlighted orange | same; highlight names + the twist word |

## Why it holds attention
1. **A rule that begs a question** in line one: "In this town nobody ever has a bad dream…" (what's the catch?).
2. **Visual contrast:** cosy pastel town ↔ dark looming threat, alternated every few shots.
3. **Camera variety:** extreme close-up on a face → window-frame shot → low-angle looming shot → wide street anchor; never the same framing twice in a row.
4. **Recurring anchor props** (star-crowned bed, patchwork quilt, the street, the big house) make a small set feel like a world and are cheap to reuse.
5. **Named side characters** appear as short vignettes, each adding stakes, then the story converges on the title promise.
6. **Ending that reframes the first line** (loop-friendly).

## Adapting it for our channel (Rey + civilians, original story)
- Series title pattern: "In this town, nobody ever …" + a rule that is secretly strange, sweet, funny or sad.
- Rey is the observer/protagonist inside the town; civilians fill the vignettes (cop, barista, grandma, delivery driver…).
- Fit the three categories by choosing the *rule*:
  - `richpoor`: "In this town nobody is ever poor… until the day Rey noticed who was paying."
  - `school`: "In this town nobody has ever failed a test… because of what the teacher keeps in the basement."
  - `funny`: "In this town nobody ever gets lost… because the delivery driver follows everyone."
- Keep scary elements mild and kid-safe (this audience is likely "made for kids"). Monster/horror = implied, not gory.
- Build reusable sets once: street, bedroom, cafe, school, mansion, park gazebo.

## Production notes
- Script by **word count**: ~2.5 words/s narrated → 168 s ≈ 420 words. Write the narration first, then shot list with a cut every ≤ 2 s.
- Generate word-timed captions from the final voiceover audio (forced alignment) so they never drift.
- Longer ≠ better: test a 45 s cut of the same story as a `short` and compare retention in `report`.
