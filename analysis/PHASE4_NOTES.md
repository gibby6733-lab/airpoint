# Phase 4 review notes: motion test v1 -> v2

Renderer: Blender Cycles (CPU), 720x1280, 32 samples, 24 fps. v2: 192 frames, mean 5.3 s/frame, 1,014 s total (v1 mean 7.1 s). EEVEE on software OpenGL was tested and rejected: 9.8-12.0 s/frame (slower than Cycles) and a different look (dark smudge at the pelvis). The graphics libraries it needed stay installed.

Final resolution chosen by the user: 1080x1920 (portrait; read as 9:16, not landscape). Spot checks of v1 scenes at 1080x1920 were 12.6-22.7 s/frame; v2's cheaper materials should be somewhat faster, but 1080x1920 has not been re-measured on v2.

| # | Issue (timestamp) | Reason | Fix | Status |
|---|---|---|---|---|
| 1 | Hook frame 1 had no pulse (0:00) | Pulse started at frame 6 | Pulse starts on frame 1 | Fixed |
| 2 | Neuron pulse collided with caption (4:00-8:00) | Camera look-ahead put the pulse low in frame | Removed look-ahead, smoothed follow, target 0.11 below the pulse | Fixed |
| 3 | Caption crossed pelvis/leg nerves in far view (2-4 s) | Figure filled the full frame height | Far view smaller and raised (figure ends near 65 % of frame height) | Fixed at the end pose; still overlaps during the pull-back |
| 4 | Caption said "Signals form at the gaps" | Brief (C7): action potentials are generated at nodes | "Action potentials form at gaps called nodes." | Fixed |
| 5 | Grain on myelin | Stochastic transparency, no denoiser | Additive glass material (no stochastic mix) | Fixed |
| 6 | No on-screen mark that nerves/neuron are simplified | Brief requires disclosure of simplifications | "Simplified illustration" footer, all frames | Fixed |

New observations in v2:
- The neuron soma at 4:00 reads as a flat lavender disc with stick dendrites; it needs a more organic shape for the full film.
- True peak of the mix is about -0.5 dBTP; the limiter will be lowered (limit 0.8) for delivery. The voiceover file should be loudness-normalised once instead of a +18 dB gain.
- Skin pelvic region is masked in the shader (stylisation, to be disclosed in the credits).
- The medical claims are still marked "verify" against full source pages; no clinician review.
