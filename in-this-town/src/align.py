"""Forced word alignment of a take against script.txt. usage: align.py ../audio/take1.mp3 -> take1.json
Engine format: X @Nullholt (CC-BY-4.0)."""
import sys, os, re, json, subprocess
import numpy as np
from pocketsphinx import Decoder
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio')
def load(f, sr): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True, check=True).stdout, 'i2')
def words(): # (shown word, lookup word, line number)
    o = []
    for i, l in enumerate(open(os.path.join(A, '..', 'script.txt'))):
        for w in l.split(): o.append((w, re.sub(r"[^a-z']", '', w.lower().replace('-', ' ').split()[0]) if '-' not in w else w.lower().strip('.,').replace('-', ' '), i))
    return o
def align(f):
    x = load(f, 16000); W = words(); pron = json.load(open(os.path.join(A, 'pron.json'))); d = Decoder(samprate=16000, beam=1e-80, wbeam=1e-60, pbeam=1e-80, loglevel='FATAL')
    toks = []; own = []
    for i, (_, k, _) in enumerate(W):
        for t in k.split(): toks.append(t); own.append(i)
    miss = [t for t in sorted(set(toks)) if d.lookup_word(t) is None and t not in pron]; assert not miss, f'add to pron.json: {miss}'
    for t, p in pron.items():
        if d.lookup_word(t) is None: d.add_word(t, p, True)
    d.set_align_text(' '.join(toks)); d.start_utt(); d.process_raw(x.tobytes(), full_utt=True); d.end_utt(); S = [s for s in d.seg() if s.word not in ('<s>', '</s>', '<sil>', '[NOISE]', '(NULL)')]
    assert len(S) == len(toks), (len(S), len(toks)); o = []
    for s, i in zip(S, own):
        a, b = s.start_frame / 100, (s.end_frame + 1) / 100
        if o and o[-1]['i'] == i: o[-1]['b'] = b
        else: o.append(dict(i=i, w=W[i][0], line=W[i][2], a=a, b=b))
    return o, len(x) / 16000
if __name__ == '__main__':
    f = sys.argv[1]; o, n = align(f); json.dump(o, open(os.path.splitext(f)[0] + '.json', 'w'), indent=0); g = [(round(q['a'] - p['b'], 2), p['w'], q['w']) for p, q in zip(o, o[1:])]
    print(os.path.basename(f), 'words', len(o), 'dur', round(n, 2), 'MINE at', [w['a'] for w in o if w['w'].startswith('MINE')], 'last word', o[-1]['w'], o[-1]['a'], o[-1]['b'], 'longest gaps', sorted(g)[-4:])
