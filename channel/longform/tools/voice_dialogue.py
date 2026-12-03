# Free multi-voice dialogue with Kokoro. Usage: python voice_dialogue.py <script.json> <out.mp3>
# Narrator (N) gets the deep treatment; characters stay natural. Writes <out>.speakers.json (speaker per sentence).
import sys, os, re, json, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
K = os.environ['KOKORO_DIR']; S = json.load(open(sys.argv[1])); out = sys.argv[2]
k = Kokoro(f'{K}/model.onnx', f'{K}/voices.npz'); SR = 24000; tmp = '/tmp/vd'; os.makedirs(tmp, exist_ok=True)
parts, speakers, prev = [np.zeros(int(0.15 * SR), np.float32)], [], None
# delivery styles: (kokoro speed, pitch factor, extra ffmpeg filters, loudness)
STYLES = {
    'normal':  (1.0,  1.0,  '', -18),
    'shout':   (1.12, 1.05, 'acompressor=threshold=0.1:ratio=4:makeup=2,', -14),
    'whisper': (0.95, 1.0,  'highpass=f=350,lowpass=f=5500,', -24),
    'nervous': (1.14, 1.03, 'vibrato=f=6.5:d=0.12,', -18),
    'smug':    (0.9,  0.97, '', -18),
    'evil':    (0.88, 0.95, 'aecho=0.8:0.7:60:0.18,', -17),
}
for line in S['lines']:
    who, text = line[0], line[1]
    opt = line[2] if len(line) > 2 else {}
    if isinstance(opt, (int, float)): opt = {'pause': opt}
    if opt.get('pause'): parts.append(np.zeros(int(opt['pause'] * SR), np.float32))  # comedic pause before this line
    spd, pitch, flt, lufs = STYLES[opt.get('style', 'normal')]
    if prev is not None and who != prev: parts.append(np.zeros(int(0.12 * SR), np.float32))  # a beat between speakers
    for s in re.findall(r'[^.?!]+[.?!]+', text):
        a, sr = k.create(s.strip(), voice=S['voices'][who], speed=(0.92 if who == 'N' else 1.0) * spd, lang='en-us'); sf.write(f'{tmp}/r.wav', a, sr)
        fx = f'asetrate={sr}*0.93,aresample={SR},atempo=1.04,bass=g=4:f=110,' if who == 'N' else (f'asetrate={sr}*{pitch},aresample={SR},atempo={1/pitch:.4f},' if pitch != 1.0 else f'aresample={SR},')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{tmp}/r.wav', '-af', fx + flt + f'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I={lufs}:TP=-1.5', '-ar', str(SR), f'{tmp}/d.wav'], check=True)
        d, _ = sf.read(f'{tmp}/d.wav', dtype='float32'); parts += [d if d.ndim == 1 else d.mean(1), np.zeros(int(0.32 * SR), np.float32)]; speakers.append(who)
    prev = who
sf.write(f'{tmp}/all.wav', np.concatenate(parts), SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{tmp}/all.wav', '-af', 'aecho=0.8:0.6:30:0.08,loudnorm=I=-16:TP=-1.5:LRA=15', '-ar', '44100', '-b:a', '160k', out], check=True)
json.dump(speakers, open(out + '.speakers.json', 'w'))
print(len(speakers), 'sentences', float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out])), 's')
