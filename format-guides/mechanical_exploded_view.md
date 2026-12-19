# Mechanical exploded view: format guide

Creative and technical notes for short, vertical films of working mechanisms, rendered with code. They come from making one film, *Inside the Watch*. The ideas for other mechanisms below are suggestions, not tested renderers.

## Make it work before you take it apart

Build the assembled mechanism first and get its motion right: one clock, real tooth counts and ratios, pitch spacing, matching tooth profiles and an escapement or cam that drives the rest. Meshing gears turn in opposite directions. A disconnected gear that spins is the fastest way to lose a viewer who knows mechanisms. Only then choreograph the exploded view on top of the working motion.

## Make the first second a payoff

Open on the complete object from a three-quarter angle, already moving toward it, with something starting to lift. Then give the viewer something new every one or two seconds: a layer separating, a screw turning out, the camera passing between parts, a macro of teeth meshing, the balance breathing. Avoid static product shots.

## How the watch film is structured

- **0–1 s:** the camera moves toward the closed watch while the sapphire lifts from the bezel.
- **1–4 s:** the case and crown withdraw; hands, dial, screws, bridges, wheels and base separate on staggered paths.
- **4–7 s:** the camera travels under the open dial, passes a screw and clears the balance rim as the wheels settle onto the plate.
- **7–11 s:** a close pass along the gear teeth to the escape wheel, the ruby pallets and the hairspring.
- **11–14 s:** the camera pulls out while every part seats in sequence, back to the opening frame.

## Choreography that reads

- Separate parts where they were built, along their own axes, not by slicing through them. Add the bores, stems and clearances that only show once parts are apart.
- Stagger the layers so each one can be read. Screws unscrew with real turns.
- While the train is disconnected, hold it at a sensible phase, such as an extreme of the balance's swing, and re-engage it before the close-ups.
- Move the camera through real 3D space with foreground parallax and changing focus targets. A zoom into a flat top view doesn't feel like going inside.
- For a loop, end every rotation on a symmetry of its part, return the camera with continuous velocity, reset anything that drifted (like the hands) off camera, and leave the duplicate end frame out of the video.

## Check it, don't eyeball it

Sample every frame, plus the loop endpoint, for part-to-part intersections and camera clearance. The watch film's check reports a closest camera clearance of 1.366 mm and lists the contacts that are intended, such as the hairspring's attachments. Decode the final file and check the frame count, the loop boundary and that the sound lines up with the motion.

## How the demo's renderer works

A C++ scene builds every part procedurally in millimetres: lathed sections, cutouts, bevels and involute teeth. A Node script reads the palette and balance size from the Skeleton Watch model and samples the simulator's beat function into a motion table. The Metal renderer adds studio reflections, Fresnel and GGX highlights, linear and circular brushing, fine scratches, voxel cone tracing for indirect light, depth of field and highlight compression, with 8 jittered samples per pixel in the final render. Python synthesizes the ticks, clicks and air movement, and FFmpeg encodes the film. The 14-second version patches the original source at build time rather than copying it.

## Adapting it to other mechanisms

- **A gearbox:** shafts, synchronisers and gear pairs; the exploded view along the shafts, a macro of a shift.
- **A pin tumbler lock:** the key lifting pins to the shear line; a cutaway rather than a full disassembly.
- **A camera shutter or aperture:** blades on pivots; a macro of the blades opening.

None of these are included or tested. The watch scene is specific to its movement: expect to build new geometry and motion for a different mechanism.

## Avoid

Random floating gears, mechanically impossible motion, parts passing through each other, the camera passing through solid metal, plastic-looking materials, overly dark scenes, excessive motion blur, slow starts, static product shots, logos and watermarks, and models without a clear license.
