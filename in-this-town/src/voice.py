"""Clean retime of a take: PSOLA tempo, semantic pauses, gentle line leveling. No EQ, compressor, de-esser or gate.
usage: voice.py ../audio/take1.mp3 -> audio/voice.wav + audio/words.json. Engine format: X @Nullholt (CC-BY-4.0)."""
import sys, os, json, subprocess
import numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'); SR = 48000; TEMPO = 1.06
def main(f):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').astype(float); W = json.load(open(os.path.splitext(f)[0] + '.json')); P = json.load(open(os.path.join(A, 'pauses.json')))
    m = call(parselmouth.Sound(x, SR), 'To Manipulation', .01, 110, 480); t = call('Create DurationTier', 'd', 0, len(x) / SR); call(t, 'Add point', 0, 1 / TEMPO); call([t, m], 'Replace duration tier'); y = call(m, 'Get resynthesis (overlap-add)').values[0]; k = len(y) / len(x)
    for w in W: w['a'] *= k; w['b'] *= k
    # gentle leveling: one smooth gain per script line, limited to +-5 dB
    L = sorted({w['line'] for w in W}); rms = {}
    for l in L: s = np.concatenate([y[int(w['a'] * SR):int(w['b'] * SR)] for w in W if w['line'] == l]); rms[l] = 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    med = np.median(list(rms.values())); g = np.interp(np.arange(len(y)) / SR, [np.mean([w['a'] for w in W if w['line'] == l]) for l in L], [np.clip((med - rms[l]) * .6, -5, 5) for l in L]); y = y * 10 ** (g / 20)
    # rebuild with target pauses. keys: 'line:<n>' before a line, 'word:<n>' before a word, 'period' floor/ceiling inside lines
    h = 10 ** (-3); lo, hi = P['sentence']; out = [np.zeros(int(P['head'] * SR))]; N = []; pos = P['head']; fade = int(.006 * SR); e = np.convolve(np.abs(y), np.ones(480) / 480, 'same'); i = 0
    gone = []; cuts = [0] # split only where there is a real gap, at its quietest point
    for j in range(1, len(W)):
        gap = W[j]['a'] - W[j - 1]['b']; end = W[j - 1]['w'][-1] in '.?!' or W[j]['line'] != W[j - 1]['line'] or f"word:{j}" in P
        if end: cuts.append(j)
    first = True
    for q, j in enumerate(cuts):
        n = cuts[q + 1] if q + 1 < len(cuts) else len(W)
        if ' '.join(w['w'] for w in W[j:n]) in P.get('drop', []): gone.append(j); continue # approved trims
        a = W[j]['a']; b = W[n - 1]['b']; pa = W[j - 1]['b'] if j else 0; nb = W[n]['a'] if n < len(W) else len(y) / SR
        a0 = max(a - min(.09, (a - pa) / 2), 0); b0 = b + min(.16 if n < len(W) else .6, (nb - b) / 2); s = y[int(a0 * SR):int(b0 * SR)].copy(); s[:fade] *= np.linspace(0, 1, fade); s[-fade:] *= np.linspace(1, 0, fade)
        if not first:
            tgt = P.get(f'word:{j}') or (P.get(f"line:{W[j]['line']}") if W[j]['line'] != W[j - 1]['line'] else None) or float(np.clip(a - pa, lo, hi)); z = max(tgt - (a - a0) - tail, 0); out.append(np.zeros(int(z * SR))); pos += int(z * SR) / SR
        for w in W[j:n]: N.append(dict(w, a=round(w['a'] - a0 + pos, 3), b=round(w['b'] - a0 + pos, 3)))
        out.append(s); pos += len(s) / SR; tail = b0 - b; first = False
    out.append(np.zeros(int(P['tail'] * SR))); v = np.concatenate(out); pk = np.abs(v).max(); v *= min(1, .89 / pk) if pk > .89 else 1; sf.write(os.path.join(A, 'voice.wav'), v, SR, subtype='PCM_24'); json.dump(N, open(os.path.join(A, 'words.json'), 'w'), indent=0)
    mi = [w for w in N if w['w'].startswith('MINE')][0]; iM = N.index(mi); assert len(gone) == len(P.get('drop', [])), 'a trim did not match'; print('voice.wav', round(len(v) / SR, 2), 's | MINE at', mi['a'], '| pause before', round(mi['a'] - N[iM - 1]['b'], 2), 'after', round(N[iM + 1]['a'] - mi['b'], 2), '| before last word', round(N[-1]['a'] - N[-2]['b'], 2), '| gain range dB', round(g.min(), 1), round(g.max(), 1), '| peak', round(np.abs(v).max(), 3))
if __name__ == '__main__': main(sys.argv[1])
