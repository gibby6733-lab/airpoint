# Phase 3 notes: motion test v1 (8 s, 720x1280, 24 fps)

Renderer: Blender 4.0.2 Cycles, CPU only (4 cores), 32 samples, no denoiser available (grain reduced afterwards with ffmpeg `hqdn3d`). EEVEE does not run here (no GPU, no EGL library); it was not installed because it was not approved.

## Measured
- 192 frames at 720x1280: mean 7.1 s/frame, max 9.9 s, total 1,358 s (22.6 min).
- Spot checks at 1080x1920 (32 samples): body shot 22.7 s, neuron shot 12.6 s per frame.
- Compose and encode (captions, audio, H.264): about 7 s.
- Full film estimate (unmeasured extrapolation): about 70 s x 24 fps = 1,680 frames, about 3.3 h at 720x1280 or about 7-8 h at 1080x1920.
- Output: 8.000 s, 192 frames, H.264 yuv420p, AAC; audio -15.7 LUFS integrated, peak about -0.6 dBFS. Full decode clean.

## Audio findings
- The ElevenLabs voiceover file is very quiet (-34.4 LUFS). It is boosted +18 dB in the mix with a limiter. A cleaner fix is to loudness-normalise the voice file once.
- Voiceover sentence boundaries (from silence detection, seconds): 0.0-3.0 messages; 3.6-7.1 brain and cord; 7.7-12.0 nerves; 12.6-17.5 neurons count; 17.9-21.2 axon; 21.7-27.9 myelin; 28.4-32.0 synapse; 32.5-36.8 messenger molecules; 37.3-41.3 sensory; 41.8-45.5 motor; 45.9-50.6 reflex; 51.0-55.9 autonomic; 56.4-59.6 sympathetic; 60.0-61.5 parasympathetic; 61.9-63.1 rest and digest; 63.7-65.0 Billions of cells; 65.4-66.5 One network.
- The test uses only two fragments of the narration; the final cut will be timed to all of it.

## Issues to take into Phase 4
1. Hook frame 1 has no pulse (it starts at about 0.25 s). Start the pulse at frame 1.
2. Shot B: the pulse sits in the lower third and collides with the caption at times. Move the camera target so the pulse sits near 35-40 % from the top.
3. Shot A: the caption crosses the pelvis nerve path; keep the key nerves above 60 % height or use a lower caption band.
4. Caption wording "Signals form at the gaps": the brief says action potentials are generated at the nodes; use that wording.
5. Skin pelvis region is masked in the shader (no mesh edit) so the translucent figure shows no genitals; disclose as a stylisation.
6. Remaining grain on the myelin sheaths; consider more samples or fewer transparent layers.
7. Spinal cord, nerves and neuron are simplified illustrations; the on-screen label should say so (not yet added).
8. Style differs from the reference: cooler holographic palette instead of warm realistic tissue; pulses are shown as glowing orbs.
