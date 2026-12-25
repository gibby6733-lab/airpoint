"""Resumable chunk renderer. python render.py WxH FPS SS OUT.mp4 [workers] [chunk_seconds]
Finished chunks are kept in tmp/<name>/ and skipped on a re-run. Engine format: X @Nullholt."""
import os, sys, time, subprocess, json, hashlib, glob
from multiprocessing import Pool
W, H = map(int, sys.argv[1].split('x')); FPS = int(sys.argv[2]); SS = int(sys.argv[3]); OUT = os.path.abspath(sys.argv[4]); NW = int(sys.argv[5]) if len(sys.argv) > 5 else 4; CS = float(sys.argv[6]) if len(sys.argv) > 6 else 2.0
if W >= 2000: assert os.environ.get('HQ') == '1', 'always render 4K with HQ=1'
from film import *
D = os.path.join(TMP, os.path.basename(OUT)[:-4]); N = int(round(DUR * FPS)); K = int(CS * FPS)
sig = hashlib.md5(b''.join(open(os.path.join(HERE, f), 'rb').read() for f in ('film.py', 'kit.py', 'sets.py', 'chars.py', 'ren.py', 'geo.py', 'ren.ispc', 'shots1.py', 'shots2.py', 'shots3.py', '../audio/words.json')) + repr((W, H, FPS, SS, K)).encode()).hexdigest()
V = ['-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium' if W >= 2000 else 'veryfast', '-threads', '2', '-bf', '2', '-g', str(FPS), '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv']
def warm(k): bake(getset(k), threads=1)
def chunk(c):
    f = f'{D}/{c:04d}.mp4'
    if os.path.exists(f) and os.path.exists(f + '.json'): return c, 0, 0
    t = time.time(); p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', *V, f + '.part.mp4'], stdin=subprocess.PIPE); bad = 0; m = []
    for i in range(c * K, min(N, (c + 1) * K)): q = {}; im = draw(i / FPS, W, H, SS, FPS, stats=q); bad += q.get('bad', 0); m.append(round(float(im[::8, ::8].mean()), 2)); p.stdin.write(im.tobytes())
    p.stdin.close(); assert p.wait() == 0; os.replace(f + '.part.mp4', f); json.dump(dict(bad=bad, mean=m), open(f + '.json', 'w')); return c, bad, time.time() - t
if __name__ == '__main__':
    os.makedirs(D, exist_ok=True); sf = D + '/sig'
    if os.path.exists(sf) and open(sf).read() != sig: [os.remove(x) for x in glob.glob(D + '/0*.mp4*')]; print('sources changed: re-rendering', flush=True)
    open(sf, 'w').write(sig); t = time.time(); C = range((N + K - 1) // K); done = 0
    with Pool(NW) as p: p.map(warm, sorted({s['set'] for s in TL}), 1)
    with Pool(NW, maxtasksperchild=12) as p:
        for c, b, s in p.imap_unordered(chunk, C):
            done += 1
            if b or done % 10 == 0 or done == len(C): print(f'{done}/{len(C)} chunks, {time.time() - t:.0f}s, eta {(time.time() - t) / done * (len(C) - done):.0f}s' + (f' BAD {b} in chunk {c}' if b else ''), flush=True)
    open(D + '/list', 'w').write(''.join(f"file '{c:04d}.mp4'\n" for c in C)); subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', D + '/list', '-c', 'copy', '-movflags', '+faststart', OUT]); print('wrote', OUT, N, 'frames', round(time.time() - t), 's', flush=True)
