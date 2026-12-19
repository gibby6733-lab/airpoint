"""Write src/film_spec.json (captions, audio timing) for compose.py. Times are film seconds
(voice starts at +0.4 s). Caption wording maps to the claim table in analysis/MEDICAL_BRIEF.md."""
import json

W, O = "w", "o"
def cap(t0, t1, lines, tag=None, **kw):
    d = {"t0": t0, "t1": t1, "tag": tag, "lines": [[[txt, c] for txt, c in ln] for ln in lines]}
    d.update(kw)
    return d

caps = [
    cap(0.4, 3.4, [[("Your body runs on", W)], [("messages.", O)]]),
    cap(4.0, 7.5, [[("Brain + spinal cord =", W)], [("central nervous system", O)]]),
    cap(8.1, 12.4, [[("Nerves branching out =", W)], [("peripheral nervous system", O)]]),
    cap(13.0, 17.9, [[("About 86 billion neurons", W)], [("in the brain \u00b7 one estimate", O)]], tag="MAGNIFIED VIEW"),
    cap(18.3, 21.6, [[("A neuron's electrical signal", W)], [("travels along its axon.", O)]]),
    cap(22.1, 24.8, [[("Myelin insulates the axon.", W)]], tag="SLOW MOTION"),
    cap(24.8, 26.8, [[("Action potentials form at", W)], [("gaps called nodes.", O)]]),
    cap(26.8, 28.6, [[("Signals travel faster.", W)]]),
    cap(28.8, 32.4, [[("At a synapse,", W)], [("the signal turns chemical.", O)]], tag="MAGNIFIED VIEW \u00b7 GAP ENLARGED"),
    cap(32.9, 37.2, [[("Messenger molecules cross", W)], [("the gap and bind receptors.", O)]], tag="MAGNIFIED VIEW \u00b7 GAP ENLARGED"),
    cap(37.7, 41.7, [[("Sensory neurons: signals", W)], [("toward brain and spinal cord.", O)]]),
    cap(42.2, 45.9, [[("Motor neurons: commands", W)], [("out to muscles and glands.", O)]]),
    cap(46.3, 51.0, [[("Some reflexes loop", W)], [("through the spinal cord.", O)]], tag="SLOW MOTION"),
    cap(51.4, 53.9, [[("Autonomic nerves handle", W)], [("involuntary functions.", O)]]),
    cap(53.9, 56.3, [[("Like heart rate", W)], [("and digestion.", O)]]),
    cap(56.8, 60.0, [[("Sympathetic: often called", W)], [("fight or flight.", O)]]),
    cap(60.0, 63.5, [[("Parasympathetic:", W)], [("rest and digest.", O)]]),
    cap(64.1, 66.9, [[("Billions of cells.", W)], [("One network.", O)]]),
    cap(66.9, 69.0, [[("Educational illustration, not medical advice;", W)], [("sizes, speeds and timing are simplified.", W)]], size_scale=0.5),
]
spec = {
    "frames_dir": "renders/film/frames", "fps": 24, "width": 1080, "height": 1920, "duration": 69.0,
    "out": "renders/nervous-system-v1.mp4", "tmp_dir": "renders/film/captions",
    "music": "assets/audio/music_film_70s.wav", "music_gain_db": -13.5,
    "voice_gain_db": 0,
    "voice": [{"src": "assets/audio/voiceover_v1_norm.wav", "start_in": 0.0, "end_in": 66.6, "at": 0.4}],
    "footer": "Simplified illustration",
    "title": "The Nervous System",
    "comment": ("Educational illustration, not medical advice; sizes, speeds and timing are simplified. "
                "Anatomy: BodyParts3D, (c) The Database Center for Life Science, licensed under CC Attribution 4.0 International, adapted. "
                "Voice: AI-generated (ElevenLabs). Music: synthesized in code."),
    "captions": caps,
}
json.dump(spec, open("src/film_spec.json", "w"), indent=1)
print("captions", len(caps))
