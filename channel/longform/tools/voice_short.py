# Free Short narration with Kokoro deep Onyx. Usage: python voice_short.py <n> [<n>...] -> channel/shorts/voice/shortNN.mp3
import sys, os, re, json, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
K = os.environ['KOKORO_DIR']; ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'shorts')
k = Kokoro(f'{K}/model.onnx', f'{K}/voices.npz'); SR = 24000
scripts = {s['n']: s for s in json.load(open(f'{ROOT}/scripts.json'))}
for n in map(int, sys.argv[1:]):
    tmp = f'/tmp/vs{n}'; os.makedirs(tmp, exist_ok=True); parts = [np.zeros(int(0.15 * SR), np.float32)]
    for s in re.findall(r'[^.?!]+[.?!]+', scripts[n]['text']):
        a, sr = k.create(s.strip(), voice='am_onyx', speed=0.92, lang='en-us'); sf.write(f'{tmp}/r.wav', a, sr)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{tmp}/r.wav', '-af', f'asetrate={sr}*0.93,aresample={SR},atempo=1.04,bass=g=4:f=110,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', f'{tmp}/d.wav'], check=True)
        d, _ = sf.read(f'{tmp}/d.wav', dtype='float32'); parts += [d if d.ndim == 1 else d.mean(1), np.zeros(int(0.3 * SR), np.float32)]
    sf.write(f'{tmp}/all.wav', np.concatenate(parts), SR)
    out = f'{ROOT}/voice/short{n:02d}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{tmp}/all.wav', '-af', 'aecho=0.8:0.6:40:0.12,loudnorm=I=-16:TP=-2', '-ar', '44100', '-b:a', '160k', out], check=True)
    print(n, round(float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out])), 1), 's')
