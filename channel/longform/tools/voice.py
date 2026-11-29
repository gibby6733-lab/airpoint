# Free narration with Kokoro (open-source, Apache 2.0) + "deep narrator" treatment.
# Usage: python voice.py <n> <outdir>   -> outdir/voiceNN.wav + voiceNN_timing.json
import sys, os, re, json, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
K = os.environ.get('KOKORO_DIR')
n, out = int(sys.argv[1]), sys.argv[2]; os.makedirs(out, exist_ok=True)
story = [s for s in json.load(open(os.path.join(os.path.dirname(__file__), '..', 'stories.json'))) if s['n'] == n][0]
k = Kokoro(f'{K}/model.onnx', f'{K}/voices.npz')
SR = 24000; LEAD, GAP, CHAP = 0.6, 0.32, 2.6
tmp = os.path.join(out, f'tmp{n}'); os.makedirs(tmp, exist_ok=True)
pieces, timing, t = [np.zeros(int(LEAD * SR), np.float32)], {'chapters': [], 'sentences': []}, LEAD
for ci, ch in enumerate(story['chapters']):
    if ci > 0: pieces.append(np.zeros(int(CHAP * SR), np.float32)); t += CHAP
    timing['chapters'].append({'title': ch['title'], 'start': t - (CHAP if ci else LEAD), 'first': len(timing['sentences'])})
    for s in re.findall(r'[^.?!]+[.?!]+', ch['text']):
        s = s.strip(); a, sr = k.create(s, voice=story['voice'], speed=0.9, lang='en-us')
        raw, dp = f'{tmp}/r.wav', f'{tmp}/d.wav'; sf.write(raw, a, sr)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'asetrate={sr}*0.93,aresample={SR},atempo=1.04,bass=g=4:f=110,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', dp], check=True)
        d, _ = sf.read(dp, dtype='float32')
        if d.ndim > 1: d = d.mean(1)
        timing['sentences'].append({'text': s, 'chapter': ci, 'start': t, 'end': t + len(d) / SR})
        pieces += [d, np.zeros(int(GAP * SR), np.float32)]; t += len(d) / SR + GAP
pieces.append(np.zeros(int(1.0 * SR), np.float32)); t += 1.0
wav = f'{out}/voice{n:02d}_dry.wav'; sf.write(wav, np.concatenate(pieces), SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', 'aecho=0.8:0.6:40:0.12,loudnorm=I=-16:TP=-2', '-ar', '48000', f'{out}/voice{n:02d}.wav'], check=True)
timing['total'] = t; json.dump(timing, open(f'{out}/voice{n:02d}_timing.json', 'w'), indent=1)
print(n, round(t, 1), 's', len(timing['sentences']), 'sentences')
