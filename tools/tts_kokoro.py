# Free narration. Download kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx releases (model-files-v1.0) next to this script. pip install kokoro-onnx soundfile
import numpy as np, soundfile as sf, json, sys
from kokoro_onnx import Kokoro
k = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")
voice = sys.argv[1]
S = ["It is the night before Thanksgiving, nineteen seventy-one.",
     "You buy a one-way ticket in Portland, Oregon, for twenty dollars, under the name Dan Cooper.",
     "Then you hand a flight attendant a note."]
sr = 24000; out = []; times = []; t = 0.0; gap = np.zeros(int(0.35 * sr), dtype=np.float32)
for s in S:
    a, sr = k.create(s, voice=voice, speed=0.95, lang="en-us")
    a = a.astype(np.float32); out += [a, gap]; times.append((t, t + len(a) / sr, s)); t += len(a) / sr + 0.35
sf.write(f"nar_{voice}.wav", np.concatenate(out), sr); json.dump(times, open(f"nar_{voice}.json", "w")); print(voice, round(t, 2))
