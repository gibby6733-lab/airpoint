# Making a batch

A batch is 5 new videos, scheduled in Buffer one per day.

## Rules from the channel owner

- Buffer: use only the Buffer connector. Never use Zapier for Buffer.
- This project covers two YouTube channels only: **Reggie Blox** and **Tindle Tales**. Never post anywhere else. If asked to post to a channel from another project, don't: tell the owner to switch projects.
- Before creating, changing the time of, or publishing any post, show the owner the channel name, title and time, and wait for a yes. This also applies to scheduled runs, and it overrides any older instruction to schedule without approval: if nobody answers, leave the posts uncreated and say what is waiting for a yes.
- No Christmas look or themes: use `start({ green: true, ... })` (green grass, leafy trees). No snow, scarves, Santa hats or sleigh bells, including in the music and story image.
- One video a day. Never two on one day.
- Separate captions for TikTok and YouTube, plus a story image, for every video.
- Send the finished videos to the owner as they are done, not all at the end.

## 1. Before starting

1. `cd videos/robox-town && npm install`. Check `python3 -c "import numpy, scipy"` (pip install if missing).
2. Buffer: organization "My organization", YouTube channel **Reggie Blox**, id `6b2e701501be4a856cf34cd0`. These videos go to Reggie Blox unless the owner names Tindle Tales. List the scheduled posts. The new videos go on the next days with no post, starting today if there is time before noon. The plan allows 10 scheduled posts in total: if they would not all fit, schedule what fits and tell the owner.
3. Credits: call ElevenLabs `account_get_usage`. One video costs about 1,600 credits with reused music: the voice only (about 1 credit per character). Word timing is free with `kit/align.py` (then `kit/fixw.py`), so skip the paid transcript. A new music track is 525. If there is not enough for the whole batch, reuse music (table below) and pay only for the voice, about 1,600 each. If that still does not cover all 5, make as many as it does cover, and say plainly how many were made, why, and when credits refill. Never buy credits or change the plan.

## 2. Each video

Write all the scripts first and start their audio together, then build the videos one after another. Only one render at a time.

1. `mkdir -p episodes/<slug>/{audio,proj/src}`. Read two finished episodes first (`ocean-closed` and `one-student` are the best models; shared props are in `kit/src/extra.js`): their `words.json`, `main.js` and `audio/cues.py`.
2. **Script**, about 1,800 to 1,880 characters including tags, giving 100 to 106 seconds:
   - First line states the impossible rule: "In this town, ...". Short deadpan sentences, about 6 words each.
   - Regulars: Milo (narrator), Waffles (duck), Doug (always the one it goes wrong for), Grandma, the mayor. Include "My name is Milo. This is my duck, Waffles."
   - Rule, funny examples, something goes wrong, a warm turn, a happy result, then a whispered twist that makes people rewatch. Three or four real pauses.
   - Delivery tags in square brackets, such as [deadpan, brisk], [quiet, sad], [whispers, mysterious].
   - Original stories only. Suitable for all ages. No real people or brands.
3. **Audio.** Never repeat a generation call to retry: it charges again. Poll the status tool instead.
   - Voice: `creative_generate_speech`, model `eleven_v4`, voice `3IiMCW5qjo1cwfL6MO6Q`, `generations_count` 1.
   - Transcript: `creative_transcribe_audio`, model `eleven_scribe_v1`, `connect_from` the voice node.
   - Music: two `creative_generate_in_flow` calls, `node_type` music, model `eleven_music_v2_5`, parameters `{"duration_seconds": 70, "instrumental": true}`. Bed A is playful, bed B is for the serious part and the happy ending. Ask for "steady even level, no vocals, original melody".
   - Sound effects: Higgs `download_sound_effect`, ids in `kit/sfx-ids.txt`; search for anything new with `search_sound_effects`. The six marked "always loaded" are needed every time.
4. Write `cfg.json` (copy the shape of a finished one): `sp`, `tr`, `A`, `B` are the generation ids, `END` is where the last word ends in the raw voice, `TAIL` 2.4, `INS` is a list of [time, seconds] pauses to add at the big moments (times in the raw voice, inside a real gap). Add `sfx`, the first 8 characters of each effect id.
5. In the episode folder: `python3 ../../kit/fetch.py`, then `python3 ../../kit/snapwords.py`, then `python3 ../../kit/timing.py`.
   Compare the transcript with the script and correct misheard words in `audio/words_fixed.json`, then run timing again.
6. **Shots:** write `proj/src/main.js`. About 75 to 80 shots, a new one every 1 to 2 seconds, each `[raw voice time, (p, t) => {...}]`. The first frame must show the impossible idea. The last shot returns to the first frame. The camera always moves. Keep faces and signs clear of the caption at 67% down, and signs fully inside the frame.
7. `bash ../../kit/build.sh`, then look at every shot: `node ../../kit/snap.js a.jpg 8 mid 0 40` and `node ../../kit/snap.js b.jpg 8 mid 40 80`. Fix anything cropped, hidden, too dark or not matching the words.
8. **Sound:** write `audio/cues.py` (`load`, `c(time, name, gain)`, `XB`/`YB` where the music changes, `DP` for the silent dips), then `bash ../../kit/audio.sh`. Wanted: -14.1 LUFS, peak at or below -1 dBFS, dips below -30, and `[]` for hidden words.
9. **Render:** `bash ../../kit/go.sh > go.log 2>&1` in the background, once. Wait for FINISHED. Then look at `final0.jpg` and `final1.jpg`, and explain any black or frozen part it lists. Do not send or schedule a video that failed a check.
10. **Story image:** `node ../../kit/story.js "Title<br>here" story.png <seconds>` and look at it. Each title line fits about 12 characters.
11. **Send** the `-upload.mp4` and `story.png` to the owner with the captions. Every caption (TikTok, and the YouTube description) is exactly 100 characters, hashtags included: a hook, a question and 3 hashtags. Count them with a script. The two captions must be different. The YouTube title ends in #shorts.
12. **Schedule:** first confirm the channel name, title and time with the owner (see the rules above). Then `upload_asset` with the file name and exact byte size, PUT the file to the address it returns, then `create_post`: `customScheduled`, `automatic`, noon America/New_York, text = YouTube description, metadata.youtube = `type` short, `title`, `categoryId` "1", `privacy` public, `madeForKids` false, `isAiGenerated` false. If Buffer refuses `automatic` because of the Free plan, use `schedulingType` `notification` (Notify Me) with the same time, and tell the owner they must finish each post from their phone. Never leave an `automatic` YouTube post scheduled on the Free plan while Buffer has it switched off: it fails. Check that the returned time is right. If a TikTok channel for the same creator is connected in Buffer, schedule the same video there with its TikTok caption at the same time.

## 3. After the batch

1. Update `IDEAS.md`.
2. Commit the new episode folders and push to `claude/practical-galileo-stj9vf`. The repository is public: `.gitignore` keeps videos, music and effects out. Check `git status` before committing, and never commit signed links or keys.
3. Tell the owner: what was made, the date each one posts, the TikTok captions to post by hand if TikTok is not connected, credits left, and anything that failed.

## Music that can be reused

Free: call `creative_get_generations` with the flow id and generation id, then put the generation ids in `cfg.json` as `A` and `B`. Do not use the same pair twice in one batch.

| Mood | Bed | Flow id | Generation id |
|---|---|---|---|
| Deadpan store bossa nova | A | DunopfabidZmv6N5niKP | 8suNcdFvaZNpPWUKUZWN |
| Tense, then tender, then hopeful | B | 6JBCGD4rIzJ2mduCQ4BK | 7VLUlaqUAR6zR9jjwGrn |
| Quirky clockwork ukulele | A | QetjFudVlE86BAP15ZG7 | km6fanw3aXIBqlaAVTMX |
| Funk, then quiet starry night | B | Z85b4TOVu1sl7TgXUhBa | vJLCSgOIz2kQrSWBViJ2 |
| Sleepy tiptoe | A | oFeqmRUeiqdc9OM5kjV3 | TFSpDb15uSiLYPmGDbVY |
| Lonely, then glowing wonder | B | 4eZJw3I5LOeXiQUmlUwv | onMKG9LVvrTo0uEQb9e9 |
| Silent film ragtime | A | JVFgTURPZSrELHdckY7d | TgPzOhMcLGIVXWFgrCwA |
| Farewell, then cheerful skipping | B | MnFJ6BtGpReWoTynJZrZ | uLQVLQOKhYHlxCW7GSYJ |
| Ticking clockwork swing | A | 1kL3BBT98kCl2onnwgO6 | Jmh17CU9cnlxamOxTNmL |
| Lullaby, then march and celebration (New Year bells) | B | xUfflr9hHz7fpAQ6HPJw | ggTuMvkDyqbg3Iz2eApb |
