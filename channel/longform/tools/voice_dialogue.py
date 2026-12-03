# Free multi-voice dialogue with Kokoro, timed for comedy.
# Usage: python voice_dialogue.py <script.json> <out.mp3>
# Writes <out>.speakers.json (speaker per sentence) and <out>.timing.json (exact start/end of every sentence).
# Script lines: [speaker, text] or [speaker, text, {"style": ..., "pause": seconds_before, "speed": multiplier}]
import sys, os, re, json, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
K = os.environ['KOKORO_DIR']; S = json.load(open(sys.argv[1])); out = sys.argv[2]
k = Kokoro(f'{K}/model.onnx', f'{K}/voices.npz'); SR = 24000; tmp = '/tmp/vd'; os.makedirs(tmp, exist_ok=True)

# delivery styles: (speed, pitch factor, extra ffmpeg filters, loudness LUFS)
STYLES = {
    'normal':  (1.0,  1.0,  '', -18),
    'fast':    (1.15, 1.0,  '', -18),
    'shout':   (1.12, 1.05, 'acompressor=threshold=0.1:ratio=4:makeup=2,', -14),
    'whisper': (0.97, 1.0,  'highpass=f=350,lowpass=f=5500,', -24),
    'nervous': (1.16, 1.03, 'vibrato=f=6.5:d=0.12,', -18),
    'smug':    (0.95, 0.97, '', -18),
    'evil':    (0.9,  0.95, 'aecho=0.8:0.7:60:0.18,', -17),
}
BASE = {'N': 1.0}          # narrator at a natural pace; characters slightly quick (comedy is snappy)
CHAR_SPEED = 1.1
GAP_SPK, GAP_SAME = 0.16, 0.10  # silence between speakers / between sentences of the same speaker

parts, speakers, timing, prev, t = [np.zeros(int(0.15 * SR), np.float32)], [], [], None, 0.15
for line in S['lines']:
    who, text = line[0], line[1]
    opt = line[2] if len(line) > 2 else {}
    if isinstance(opt, (int, float)): opt = {'pause': opt}
    spd, pitch, flt, lufs = STYLES[opt.get('style', 'normal')]
    gap = opt['pause'] if 'pause' in opt else (GAP_SPK if prev is not None and who != prev else 0)
    if gap: parts.append(np.zeros(int(gap * SR), np.float32)); t += gap
    for s in re.findall(r'[^.?!]+[.?!]+', text):
        a, sr = k.create(s.strip(), voice=S['voices'][who], speed=BASE.get(who, CHAR_SPEED) * spd * opt.get('speed', 1.0), lang='en-us')
        sf.write(f'{tmp}/r.wav', a, sr)
        if who == 'N': fx = f'asetrate={sr}*0.94,aresample={SR},atempo=1.064,bass=g=4:f=110,'
        elif pitch != 1.0: fx = f'asetrate={sr}*{pitch},aresample={SR},atempo={1 / pitch:.4f},'
        else: fx = f'aresample={SR},'
        trim = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{tmp}/r.wav', '-af', fx + flt + trim + f'loudnorm=I={lufs}:TP=-1.5', '-ar', str(SR), f'{tmp}/d.wav'], check=True)
        d, _ = sf.read(f'{tmp}/d.wav', dtype='float32'); d = d if d.ndim == 1 else d.mean(1)
        timing.append({'start': round(t, 3), 'end': round(t + len(d) / SR, 3)}); speakers.append(who)
        parts += [d, np.zeros(int(GAP_SAME * SR), np.float32)]; t += len(d) / SR + GAP_SAME
    prev = who
parts.append(np.zeros(int(0.6 * SR), np.float32))
sf.write(f'{tmp}/all.wav', np.concatenate(parts), SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{tmp}/all.wav', '-af', 'aecho=0.8:0.6:30:0.08,loudnorm=I=-16:TP=-1.5:LRA=15', '-ar', '44100', '-b:a', '160k', out], check=True)
json.dump(speakers, open(out + '.speakers.json', 'w')); json.dump(timing, open(out + '.timing.json', 'w'))
print(len(speakers), 'sentences', float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out])), 's')
