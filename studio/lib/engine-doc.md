# PROJECT FILES (virtual, versioned; every write keeps the old version)
brief.md                      the user's brief (read-only)
script/script.md              prose script                    (Script agent)
script/scenes.json            scene plan                      (Script agent)
characters/<id>.json          character sheets                (Character agent)
environments/<id>.json        backgrounds, props, lighting    (Environment agent)
scenes/<scene_id>.json        scene spec: staging, clips, camera, dialogue (Animation agent)
notes/*.md                    free notes (anyone)
The file name stem MUST equal the "id" inside the JSON. For .json files pass `content` as a JSON OBJECT (not a string).

# SCENE ENGINE ("Stagehand") — world is 1600x900 units, origin top-left, y grows DOWNWARD.
Default ground line is y=700 (environment may set background.ground.y). Larger y = nearer the camera. Camera at zoom 1 shows the whole world.
Objects: x = horizontal CENTER, y = BOTTOM edge (circle/sun/cloud: x,y = CENTER). Anything standing must have bottom y >= ground.y (e.g. 740 for ground 700).
Object types: rect circle building tree cloud hill door window desk chair board lamp box ball bench locker table sun fence bush car sign wall.
Objects that hang/float on purpose (wall boards, windows, lamps on a wall) need "onGround": false. Resting on another prop: "restsOn":"<propId>".
Solid (characters must not overlap them): desk box bench wall table board locker counter car. Override with "solid": true/false.

characters/<id>.json
{"id":"mia","name":"Mia","skin":"#e0ac69","hair":{"style":"ponytail","color":"#5a2d0c"},"outfit":{"top":"#a855f7","bottom":"#1f2937","shoes":"#111111"},
 "height":180,"parts":["head","torso","armL","armR","legL","legR"],"rig":{"joints":["neck","shoulderL","shoulderR","hipL","hipR"]},"description":"..."}
 hair.style one of: short spiky long cap bald ponytail bun.  ALL six parts and ALL five joints are required for every character.

environments/<id>.json
{"id":"schoolyard","background":{"sky":["#9ad1ff","#e6f4ff"],"ground":{"y":700,"color":"#5b8c4a"},
   "layers":[{"type":"building","x":1100,"y":700,"w":500,"h":380,"color":"#b5533c"},{"type":"tree","x":200,"y":700,"w":160,"h":300,"color":"#2f7d32"}]},
 "lighting":{"ambient":1.0,"tint":{"color":"#ffcc88","alpha":0.08},"sun":{"x":300,"y":120,"intensity":1}},
 "props":[{"id":"bench1","type":"bench","x":900,"y":740,"w":200,"h":90,"color":"#8b5a2b"}],"foreground":[]}
 lighting.ambient: 0.35–1.3 (1 = normal). Interior scenes: use layers (type "wall"/"rect" big panels, "window", "board") and ground = the floor.

scenes/<scene_id>.json
{"id":"scene_01","order":1,"title":"Arrival","duration":5,"environment":"schoolyard",
 "characters":[{"id":"mia","ref":"mia","x":200,"y":740,"scale":1,"facing":1,
    "clips":[{"start":0,"end":2,"action":"walk","from":[200,740],"to":[600,740]},{"start":2,"end":5,"action":"talk"}]}],
 "camera":[{"t":0,"x":800,"y":450,"zoom":1},{"t":5,"x":800,"y":450,"zoom":1.2}],
 "dialogue":[{"t":2.2,"dur":2.5,"speaker":"mia","text":"Hello everyone!"}],
 "transition":{"in":"fade","out":"fade","in_dur":0.4,"out_dur":0.4},"props":[]}
 actions: idle walk run wave jump talk sit point.  Clip "from" defaults to where the previous clip ended — never jump positions between clips.
 Cover the whole duration with clips. Keep characters inside x∈[0,1600], feet y between ground.y and ~850. Camera keyframes {t,x,y,zoom}: zoom 0.4–3.5; the camera must keep any speaking character in view.
 "ref" = character sheet id; "id" = instance id used by dialogue.speaker. Do NOT add "appearance" or "omit" overrides (they cause continuity errors).
 Scene extras allowed: "props" (additional props), "background"/"lighting" overrides. transition: "cut" or "fade" only.
 Rendered output: dialogue appears as burned-in subtitles. There is NO audio track in this build.

script/scenes.json
{"title":"...","logline":"...","characters":[{"id":"mia","name":"Mia","description":"..."}],"locations":[{"id":"schoolyard","description":"..."}],
 "scenes":[{"id":"scene_01","order":1,"title":"...","summary":"...","duration":5,"environment":"schoolyard","characters":["mia"],
   "dialogue":[{"speaker":"mia","text":"..."}]}]}
