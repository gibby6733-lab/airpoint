# Environment & background quality pass: report

Scope: backgrounds only. No character, rig or animation file was touched. Episode layout and town seed are unchanged.

## Pass 1: inspection (25 shot cameras, characters hidden via `?nocast=1`)
Defects found:
- Cafe/classroom: flat walls, no trim, no door, no switches/outlets, windows showing a flat sky colour, blob plants, plain block books, empty tables and desks, hot white window-light patch on the cafe floor.
- Streets: most shots are low and dominated by bare asphalt, so foreground has little to read (not changed this pass, see "Not done").

## Passes 2-5: fixes (`art3d/env_detail.js`, wired from `town_interiors.js`)
- Geometry/placement: removed a duplicate dark "door" slab in the classroom and replaced it with a real framed door; ceiling panels flush with the ceiling; coat rail kept within the wall length; curtains only on outer sides so they no longer cover the menu board; nothing placed on character marks (scene audit T8 = 0).
- Materials: kept controlled (no new bump); subtle wood-grain generator available for furniture; exterior backdrop texture (sky, clouds, hills, rooftops, trees) behind every window, with a faint glass sheen.
- Details: baseboard cap rail, two-step crown moulding, corner posts, window header/sill/apron/sash lock, curtains with rod, finials, tie-back (cafe), blinds (classroom), door with frame/panels/hinges/lever/kick plate, light switch, outlets, rugs with fringe, leafy plants in pots with saucers, natural book rows with a leaning book and bookends, cup/napkin/vase table settings, cake dome and till on the cafe counter, pencil cup and books on the teacher desk, chalk tray, wall bin, fluorescent ceiling panels.
- Lighting: window spot intensity 150 to 105 to cut the hot floor patch.
- Performance: shared geometry and cached materials; only small meshes added.

## Passes 6-7: all-angle inspection
`art/anim/envlab/cafe_before_after_7angles.jpg` and `classroom_before_after_7angles.jpg` (front, two wide, close-back, side, door, ceiling, before row then after row). Viewer: `art3d/env_angles_run.js`.

## Checks
- Scene audit T1-T8, 2100 frames: 0 issues.
- Framing check `check_ep4.js`: ALL FRAMES OK.
- Unit tests: 11 OK.

## Remaining / not done
- Outdoor (trees, grass, fences, streetlights, gardens) was inspected but not changed: the town uses a shared seeded rng, so edits risk moving the whole layout. A local-rng pass is the next step.
- Bakery, living room and hospital sets share the same trim, windows, plants and shelves but were not inspected from every angle.
- The open camera side of each set shows empty background past the wall end from extreme side angles (by design, off-frame in the episode).
- Furniture (chairs, desks) is still blocky by Roblox style; hot floor patch reduced, not removed.
- Episode video was NOT re-rendered; the changes appear in the next render. I have not watched any footage in motion.
