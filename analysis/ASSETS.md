# Assets record (Phase 2)

Status: DRAFT for approval. Date of download and license check: **2026-12-19 (UTC)**.

## BodyParts3D (third-party anatomy meshes)

| Field | Value |
|---|---|
| Source | BodyParts3D, Database Center for Life Science (DBCLS), LSDB Archive |
| Official license page (read 2026-12-19) | https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html , "Last updated: 2025/02/27" |
| License | Creative Commons Attribution 4.0 International (CC BY 4.0) |
| Required attribution (copied from the official page) | "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International" |
| Permitted | Access, redistribute, and create and distribute derivative works, with attribution |
| Download page | https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html |
| Release | `LATEST`, BodyParts3D 4.0, OBJ, 99% polygon-reduced, PART-OF tree |
| Files | `partof_BP3D_4.0_obj_99.zip` (64,785,437 bytes), `partof_parts_list_e.txt`, `partof_element_parts.txt`, `partof_inclusion_relation_list.txt` |
| Local path | `assets/bodyparts3d/download/` (originals), `assets/bodyparts3d/extracted/` (unzipped; 1,258 OBJ files, 210 MB) |
| Checksums | `assets/bodyparts3d/download/SHA256SUMS`; zip = `1fba9424c85fafa28ccebf939fd4a6b36cce216f51ae5936f790b0419cccee11` |
| Downloaded at | `assets/bodyparts3d/download/downloaded_at.txt` |

Parts used so far (concept id, element files): skin FMA7163 (FJ2810); brain FMA50801 (59 meshes incl. cerebellum, brainstem); spinal cord FMA7647 (FJ1737); heart FMA7088 (83 meshes); stomach FMA7148 (FJ2564); right hand FMA9713 (19 meshes).

Changes made by this project (no geometry edited): scaled from millimetres to metres (x0.001); rotated -90 degrees about X so the head is up; assigned our own materials and colours; lit and rendered. Rendering and re-colouring are adaptations, which CC BY requires us to say.

Checked in stills (`renders/phase2/v1/`):
- Scale: body 1.72 m tall, brain about 13.9 x 18.0 x 16.6 cm, heart about 11.6 cm. All plausible.
- Orientation: the raw data is upside-down after import; fixed by the rotation above. Verified front, side, back and three-quarter views.
- **Problem: the spinal cord mesh is only a 3.6 cm segment.** It is unusable as a full cord.
- **Problem: BodyParts3D has no peripheral nerves** (no nerve entries in the official parts list).
- Brain: folds and cerebellum look intact at moderate distance; faceting and grain are visible up close (99% reduced mesh, 24 samples, no denoiser). Heart is small and low-detail at body scale.

## Built in code (no third-party license)

Spinal cord (full length), spinal cross-section, peripheral nerve trunks, neuron, myelin, synapse, vesicles, hand/fingertip and cup if needed, pulses and glows. To be written in `src/`.

## Audio

| Item | Source | Notes |
|---|---|---|
| Voiceover | ElevenLabs text-to-speech, model `eleven_v4`, voice "Professor Helen - Warm Educator" (voice id `XwcbH4o4p2npvyrDrLFX`) | Generated 2026-12-19 from `analysis/NARRATION.md`; 66.5 s, mono, 44.1 kHz MP3; 494 credits (about $0.09). Saved at `assets/audio/voiceover_v1.mp3`; sha256 in `assets/audio/SHA256SUMS`. **The voice is an AI voice and must be disclosed.** ElevenLabs' terms for this voice (a library voice) and for commercial use have **not been read**; check before publishing |
| Music | Synthesized in code (calm ambient pad), to be written in `src/` | Original, no third-party license. Not yet made |

## Open items before Phase 3

1. Approve BodyParts3D CC BY 4.0 use and the attribution above.
2. Approve building the full spinal cord and nerves in code.
3. Decide how much of the brain should show: translucent skin hides detail; the plan is to hide or fade skin for brain shots.
