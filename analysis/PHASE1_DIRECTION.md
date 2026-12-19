# Phase 1: Direction (draft for approval)

## Inputs
- 3D assets: none. Engineering references: none. Reference clips: none. Geometry fully procedural.
- No licensed assets are used, so there is nothing to credit yet.

## Measured environment (this ephemeral cloud container)
| Item | Finding |
| --- | --- |
| OS / CPU / RAM / disk | Ubuntu 24.04.5, x86_64, 4 cores, 15 GiB RAM, ~60 GB free |
| GPU | None (no /dev/dri); all rendering is CPU/software |
| Blender | 4.0.2 (apt), bundled Python 3.12.3, no numpy inside Blender |
| System Python | 3.13 with numpy 2.5.3, no scipy |
| FFmpeg / FFprobe | 6.1.1, libx264 and native aac encoders present |
| Display | headless; Xvfb present |

## Benchmark: plain sphere-and-floor scene, 1080 x 1920, no engine geometry
| Engine | Time per frame | Visual result |
| --- | --- | --- |
| EEVEE, 16 samples, software GL | 4.5 s | Polished metal renders black (no environment reflections); banded contact shadow; EGL init errors logged |
| Cycles CPU, 64 samples, no denoise | 30.2 s | Correct metal reflections and soft shadows; visible grain |
Extrapolation (not measured on the real scene): 1800 frames x 30 s is about 15 h of render time.
A real engine scene will be slower. Risks: grain without a denoiser, long unattended runs in an ephemeral container.

## Candidate backends (none selected; evaluation continues in Phase 2)
1. Blender Python + Cycles CPU: best measured image quality, scriptable procedural geometry, slow.
2. Blender Python + EEVEE (software GL): fast, but failed the reflection test; not suitable for polished metal.
3. Custom CPU path/ray renderer (C++/Python): full control, high build cost, unproven quality.
4. Headless Chromium WebGL/WebGPU: unmeasured; software-only here, quality and speed unknown.

## Engine definition (proposed, to be validated in Phase 2)
90-degree V8, cross-plane crankshaft, firing order 1-8-4-3-6-5-7-2, four-stroke (720 degrees per cycle,
one firing every 90 degrees of crank), camshaft at exactly half crank speed. Crank-slider geometry
with stroke 92 mm (crank radius 46 mm), bore 96 mm, connecting rod 152 mm (rod ratio about 1.65).
Piston position x(theta) = r cos(theta) + sqrt(l^2 - r^2 sin^2(theta)). All dimensions are
placeholders chosen to be plausible, not taken from any specific engine.

## Concept A (recommended): "Anatomy Ascent"
Vertical, tower-like explosion, ideal for 9:16. The engine stands in the frame; layers separate upward and
downward along real assembly axes while the camera climbs through the gaps.
| Time | Beat |
| --- | --- |
| 0-5 s | Camera pushes toward the assembled engine; valve covers lift |
| 5-15 s | Heads and valvetrain separate along the bore axes; camshaft, lifters, pushrods and rockers read as layers |
| 15-27 s | Camera descends between the banks: pistons and rods withdraw along the bores |
| 27-40 s | Pass under the block into the crank: macro of crank throws, rods and bearings, balanced cross-plane motion |
| 40-52 s | Reassembly in sequence, camera rising and orbiting |
| 52-60 s | Hero three-quarter hold, engine at idle speed, sound decays, fade |

## Concept B: "Crankshaft Corridor"
Horizontal explosion along the crank axis, the camera tracks along the crank like a corridor; V banks splay
outward. Stronger sense of depth, weaker fit to 9:16 and more risk of camera clearance problems.
| Time | Beat |
| --- | --- |
| 0-6 s | Establishing three-quarter push-in |
| 6-24 s | Banks and heads splay outward, camera enters along the crank axis |
| 24-42 s | Travelling macro through main bearings, rods and cam drive |
| 42-54 s | Reassembly toward the camera |
| 54-60 s | Hero hold and fade |

## Decisions needed from you at this gate
1. Choose Concept A or B (or a blend).
2. Valvetrain: pushrod OHV with one central camshaft (recommended: fewer parts, one cam at half speed,
   16 lifters/pushrods/rockers) versus DOHC 32-valve (more parts, four cams, much heavier to build and check).
3. Approve the engine parameters above, or give your own.
4. Accept the Cycles CPU render-time risk (about 15 h extrapolated), or choose to reduce samples, scene
   complexity or add a post-render ffmpeg denoise. Resolution and frame count stay fixed per the brief.
