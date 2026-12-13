# Feature reel v1 (production-asset showcase)

`art/anim/feature-reel-v1.mp4` — 1080x1920, 30 fps, 20.5 s, silent. Page: `art3d/story_feat.html` (+ `.js`), shot list: `docs/feature-reel-shots30.json`.
Render: `PAGE=story_feat.html node render_anim.js <dir> 1080 1920 30 2 0 615` (2 workers).

New assets (all in `art3d/`):
- `hero.js`: `plankMat` (nailed planks), `quiltMat`, `makeCreature()` (original "Hollow Postmaster": cracked skull, teeth, jaw, horns, wings, `setJaw`, `headOnly`), `makeHouse` (boarded windows, tower), `makeIronFence`, `makeLadder`, `makeLantern`, `makeNightStreet`, `makeBedroom`, `makePark(crowd)`.
- `rig.js`: expressions `cry/worried/wide/sleep`; `patTex` (hstripe, vstripe, plaid, stars, dots); hair styles `spiky/bowl/long`; `shirtMap/sleeveMap/pantsMap`.
- `civilians.js`: stripe_kid, bee_kid, plaid_dad, yellow_mom, pj_girl, pj_boy, elder.
- `look.js`: optional depth of field `setDof({focus, ap, max})`; firefly clamp before bloom (fixes a 4-frame white bloom blob caused by an HDR spike in the night street, frames 143-146).
- Thin caption style (demo only, ffmpeg drawtext): Liberation Sans Bold 54, border 3, y = 0.74h. Not yet in `tools/mkcap_ep001.py`.

QC: `qc_video.py` with the shots json = 0 issues. Checked from frame sheets only; motion, and audio (silent) not reviewed.
