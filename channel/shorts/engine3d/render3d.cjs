// 3D renderer: 2D characters (our engine, thick ink) as billboards inside three.js sets, with real camera moves.
// Usage: NODE_PATH=$(npm root -g) node render3d.cjs <n> <voice.mp3> <outdir> [--draft] [--stills=t1,t2,...]
// Needs: three build dir in THREE_DIR (default: scratchpad three install), Playwright Chromium, ffmpeg.
// The episode's shots live in engine3d/episodes/<n>.cjs (see 103.cjs).
const path = require('path'), fs = require('fs'), http = require('http');
const { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');
const E = path.join(__dirname, '..', 'engine');
const C = require(path.join(E, 'core.cjs'));
const SCENES = require(path.join(E, 'scenes.cjs'));
const SK = '/root/.claude/skills/directing-stickman-videos';
const { createCanvas, loadImage } = require(SK + '/node_modules/@napi-rs/canvas');
const { W, H, g, clamp, ease } = C;

const n = parseInt(process.argv[2], 10), AUDIO = process.argv[3], OUT = path.resolve(process.argv[4]);
const DRAFT = process.argv.includes('--draft');
const STILLS = (process.argv.find(a => a.startsWith('--stills=')) || '').slice(9).split(',').filter(Boolean).map(Number);
const THREE_DIR = process.env.THREE_DIR || '/tmp/claude-0/-home-user-airpoint/86ebcf8c-7fb8-55f0-adb7-44f9ab374dc1/scratchpad/three/node_modules/three/build';
const FPS = DRAFT ? 12 : 30;
fs.mkdirSync(OUT, { recursive: true });
const S = JSON.parse(fs.readFileSync(path.join(E, '..', 'scripts.json'), 'utf8')).find(s => s.n === n);
const scene = SCENES[n];

// ---------- timing (exact per-sentence timing from the dialogue voice tool) ----------
const probe = f => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
const VO_DUR = probe(AUDIO), LEAD = 0.35, TOTAL = VO_DUR + LEAD + (SCENES[n].tail || 1.2);
const sentences = S.text.match(/[^.?!]+[.?!]+/g).map(s => s.trim());
const EXACT = JSON.parse(fs.readFileSync(path.join(E, '..', S.timing), 'utf8'));
if (EXACT.length !== sentences.length) throw new Error(`timing has ${EXACT.length} sentences, text has ${sentences.length}`);
const SENT = sentences.map((t, i) => ({ text: t, start: EXACT[i].start + LEAD, end: EXACT[i].end + LEAD }));
const WORDS = [];
SENT.forEach((s, si) => { const ws = s.text.split(/\s+/); const wt = ws.map(w => w.length + 2); const tot = wt.reduce((a, b) => a + b, 0); let t = s.start; const dur = (s.end - s.start) * 0.94; ws.forEach((w, i) => { const d = dur * wt[i] / tot; WORDS.push({ w, start: t, end: t + d, si }); t += d; }); });
const CHUNKS = []; { let cur = []; WORDS.forEach((w, i) => { cur.push(w); const nx = WORDS[i + 1]; if (cur.length >= 3 || /[.,?!]$/.test(w.w) || !nx || nx.si !== w.si) { CHUNKS.push(cur); cur = []; } }); }
const ctx = { S, SENT, WORDS, TOTAL, scene };
const at = (si, off = 0) => SENT[Math.min(si, SENT.length - 1)].start + off;
const SPK = scene.speakers || []; const SPK_COL = Object.assign({ N: '#ffd23f', D: '#ff9a3c', M: '#6ec8ff' }, scene.speakerColors || {});
const qIdx = scene.question ? -1 : SENT.length - 1; // with scene.question, every line gets captions and the question is a silent end card

// ---------- camera helpers ----------
const sm = x => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k, lv = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
// keys: [{t, pos, look, fov, ease?}] (absolute times). Each segment eases in and out unless ease:'lin'|'in'|'out'.
function path3(keys, T) { let i = 0; while (i < keys.length - 2 && T > keys[i + 1].t) i++; const a = keys[i], b = keys[i + 1] || a; let k = clamp((T - a.t) / Math.max(1e-3, b.t - a.t)); const e = b.ease || 'io'; k = e === 'lin' ? k : e === 'in' ? k * k * k : e === 'out' ? 1 - Math.pow(1 - k, 3) : sm(k); return { pos: lv(a.pos, b.pos, k), look: lv(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) }; }
const orbit = (c, r, ang, y) => [c[0] + Math.sin(ang) * r, y, c[2] + Math.cos(ang) * r];
const EP = require(path.join(__dirname, 'episodes', n + '.cjs'))({ at, path3, orbit, C, cast: SCENES._cast, ctx, TOTAL, ease, clamp });
const shots = EP.shots.map((s, i) => ({ ...s, start: i === 0 ? 0 : at(s.at, -0.08) }));
shots.forEach((s, i) => s.end = i + 1 < shots.length ? shots[i + 1].start : TOTAL);
const ZOOMS = (scene.zooms || []).map(([si, off = 0, k = 0.12]) => ({ t: at(si, off), k }));
const FREEZES = (scene.freezes || []).map(([si, off = 0, d = 0.8]) => ({ t: at(si, off), d }));

// ---------- 2D character sprites (thick features, no 2D floor shadow: the 3D set casts it) ----------
C.STYLE.ink = 11; C.STYLE.shadows = false;
// figure drawn at s=3.2 with feet at y=1760, cropped to 600x1200 from (240,700): an adult is ~1.75 m tall
const SW = 600, SH = 1200, SX = 240, SY = 700, FX = 540, FY = 1760, FS = 3.2, PPM = 524, BH = SH / PPM, FOOT = (SY + SH - FY) / SH, sprite = createCanvas(SW, SH), sg = sprite.getContext('2d');
const spriteCache = new Map();
function drawSprite(key, draw) {
  if (key && spriteCache.has(key)) return spriteCache.get(key);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); const r = draw(FX, FY, FS) || {};
  sg.clearRect(0, 0, SW, SH); sg.drawImage(C.canvas, SX, SY, SW, SH, 0, 0, SW, SH);
  const res = { url: 'data:image/png;base64,' + sprite.toBuffer('image/png').toString('base64'), headY: r.hd ? BH * (1 - FOOT) - (r.hd[1] - SY) / PPM : 1.6 };
  if (key) spriteCache.set(key, res); return res;
}

// ---------- HUD (drawn in Node over the 3D frame) ----------
function drawCaption(T) {
  const ch = CHUNKS.find(c => T >= c[0].start - 0.02 && T < c[c.length - 1].end + 0.12); if (!ch || ch[0].si === qIdx) return;
  const age = T - ch[0].start; const pop = 1 + 0.12 * Math.max(0, 1 - age / 0.12);
  g.save(); g.translate(W / 2, scene.capY || 1440); g.scale(pop, pop); g.font = '86px "Archivo Black"'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const words = ch.map(w => w.w.toUpperCase()); const widths = words.map(w => g.measureText(w + ' ').width); const total = widths.reduce((a, b) => a + b, 0) - g.measureText(' ').width;
  const sc = total > 980 ? 980 / total : 1; g.scale(sc, sc); let x = -total / 2;
  words.forEach((w, i) => { const active = T >= ch[i].start && T < ch[i].end + 0.05; g.lineWidth = 18; g.strokeStyle = '#000'; g.strokeText(w, x, 0); g.fillStyle = active ? (SPK_COL[SPK[ch[i].si]] || '#ffd23f') : '#ffffff'; g.fillText(w, x, 0); x += widths[i]; });
  g.restore(); g.textBaseline = 'alphabetic';
}
function drawHook(T) { const a = clamp(1 - (T - 2.6) / 0.3); if (a <= 0) return; g.save(); g.globalAlpha = a; const s = 1 + 0.06 * Math.max(0, 1 - T / 0.25); g.translate(W / 2, 330); g.scale(s, s); C.textBox(scene.hook.toUpperCase(), 0, 0, 92, '#ffffff', '#000', 20, 'Archivo Black', 'center', 940); g.restore(); }
function drawQuestion(T) { const last = SENT[SENT.length - 1]; const st = scene.question ? { start: last.end + 0.25, text: scene.question } : SENT[qIdx]; const a = clamp((T - st.start + 0.1) / 0.25); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, W, H); const s = 0.9 + 0.1 * ease(clamp((T - st.start) / 0.35)); g.translate(W / 2, 270); g.scale(s, s); const qh = C.textBox(st.text.toUpperCase(), 0, 0, 80, '#ffd23f', '#000', 20, 'Archivo Black', 'center', 900); C.textBox('COMMENT BELOW', 0, qh / 2 + 90, 54, '#ffffff', '#000', 14, 'Archivo Black', 'center', 920); g.restore(); }
const TAGS = { linda: ['LINDA', '#d0487a', 'L'], dave: ['DAVE', '#a0642a', 'D'], me: ['ME', '#2a6ad0', 'M'] };
function drawTags(T, heads) {
  const si = SENT.findIndex(s => T >= s.start && T < s.end - 0.03); if (si < 0) return;
  for (const [name, [txt, col, who]] of Object.entries(TAGS)) { const hp = heads[name]; if (!hp || !hp[2] || SPK[si] !== who) continue;
    const x = clamp(hp[0], 140, W - 140), y = clamp(hp[1], 520, 1250); g.font = '46px "Archivo Black"'; const w = g.measureText(txt).width + 40; g.fillStyle = col; g.beginPath(); g.roundRect(x - w / 2, y - 34, w, 66, 18); g.fill(); g.lineWidth = 5; g.strokeStyle = '#000'; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
}

(async () => {
  const pageHtml = fs.readFileSync(path.join(__dirname, 'page.html'));
  const srv = http.createServer((q, r) => { if (q.url.startsWith('/three/')) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync(path.join(THREE_DIR, path.basename(q.url)))); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(pageHtml); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: W, height: H } });
  page.on('console', m => { if (m.type() === 'error') console.error('page:', m.text()); }); page.on('pageerror', e => console.error('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.setup);
  await page.evaluate(c => window.setup(c), { sets: EP.sets, hallNums: EP.hallNums, chars: EP.chars.map(c => ({ name: c, h: BH, foot: FOOT })) });
  const canvasEl = await page.$('canvas');
  const sent = {}; // last sprite url sent per character (only send changes)
  async function render3D(T, sh) {
    C.setTime(T);
    const st = sh.state ? sh.state(T) : {}; const cam = sh.cam(T);
    const zr = ZOOMS.reduce((m, z) => { const a = T - z.t; return a >= 0 && a < 0.9 ? Math.max(m, z.k * (a < 0.12 ? a / 0.12 : Math.pow(1 - (a - 0.12) / 0.78, 2))) : m; }, 0);
    const since = T - sh.start; const punch = 1 + 0.06 * Math.pow(Math.max(0, 1 - since / 0.28), 2);
    const hand = sh.hand === undefined ? 1 : sh.hand; const kick = sh.kick ? sh.kick(T) : 0;
    const nz = [Math.sin(T * 2.1) * 0.012 + Math.sin(T * 5.3) * 0.005 + (Math.random() - 0.5) * 0.05 * kick, Math.cos(T * 1.7) * 0.01 + (Math.random() - 0.5) * 0.05 * kick, 0].map(v => v * hand);
    st.cam = { pos: cam.pos.map((v, j) => v + (nz[j] || 0)), look: cam.look, fov: cam.fov / ((1 + zr) * punch), roll: (cam.roll || 0) + Math.sin(T * 0.8) * 0.012 * hand };
    const chars = {}; for (const [name, c] of Object.entries(sh.chars ? sh.chars(T) : {})) { const sp = drawSprite(c.key ? name + '|' + c.key : null, c.draw); chars[name] = { x: c.x, z: c.z, y: c.y, tint: c.tint || sh.tint, shadow: c.shadow, headY: sp.headY + (c.y || 0) + 0.42 }; if (sent[name] !== sp.url) { chars[name].url = sp.url; sent[name] = sp.url; } }
    st.chars = chars;
    const res = await page.evaluate(([t, s]) => window.frame(t, s), [T, st]);
    const jpg = await canvasEl.screenshot({ type: 'jpeg', quality: 93 });
    return { img: await loadImage(jpg), res, jpg };
  }
  let first = null, last = null, prevImg = null;
  async function composite(T) {
    const fz = FREEZES.find(z => T >= z.t && T < z.t + z.d); const TD = fz ? fz.t : T;
    const sh = shots.find(s => TD >= s.start && TD < s.end) || shots[shots.length - 1];
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    let heads = {}, points = {};
    if (sh.flat) { C.setTime(TD); sh.flat(TD); }
    else {
      const fr = fz && last ? last : await render3D(TD, sh); if (!fz) last = fr; heads = fr.res.heads; points = fr.res.points;
      if (fz) { const k = 1 + 0.08 * clamp((T - fz.t) / 0.2); g.save(); g.translate(W / 2, H / 2); g.scale(k, k); g.drawImage(fr.img, -W / 2, -H / 2); g.restore(); } else g.drawImage(fr.img, 0, 0);
      // whip pans: smear with the previous frame
      if (sh.blur && prevImg) { const bl = sh.blur(T); if (bl > 0) { g.globalAlpha = bl; g.drawImage(prevImg, 0, 0); g.globalAlpha = 1; } }
      prevImg = fr.img; if (!first) first = fr;
      const mood = sh.mood || scene.mood;
      if (mood) { const M = { warm: 'rgba(255,170,90,0.22)', cold: 'rgba(70,130,255,0.18)', night: 'rgba(30,50,140,0.3)', danger: 'rgba(255,40,30,0.3)' }; g.globalCompositeOperation = 'soft-light'; g.fillStyle = M[mood] || mood; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
        if (mood === 'danger') { const fl = Math.max(0, Math.sin(T * 9)) * (0.5 + 0.5 * Math.sin(T * 2.3)); g.fillStyle = `rgba(255,20,20,${0.10 * fl})`; g.fillRect(0, 0, W, H); } }
      if (mood === 'sepia') { g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,0.75)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'color'; g.fillStyle = 'rgba(160,110,50,0.45)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
      if (fz) { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,240,200,0.12)'; g.fillRect(0, 0, W, H); }
      if (sh.post) sh.post(TD, points, heads);
      if (!process.argv.includes('--nohud')) drawTags(T, heads);
    }
    if (scene.loop && first && T > TOTAL - 0.55) { g.globalAlpha = clamp((T - (TOTAL - 0.55)) / 0.5); g.drawImage(first.img, 0, 0); g.globalAlpha = 1; }
    if (T - sh.start < 0.07 && sh.hit) C.flash(0.35);
    C.dust(T, 0.12, 30); C.vignette(0.5); C.grain(0.025);
    if (!process.argv.includes('--nohud')) { drawHook(T); drawCaption(T); drawQuestion(T); }
  }
  if (STILLS.length) { for (const T of STILLS) { await composite(T); fs.writeFileSync(path.join(OUT, `still_${T.toFixed(2)}.jpg`), C.canvas.toBuffer('image/jpeg', 85)); console.log('still', T); } await b.close(); srv.close(); return; }

  const vid = path.join(OUT, `ep${n}_video.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', DRAFT ? '26' : '18', '-preset', DRAFT ? 'veryfast' : 'medium', vid], { stdio: ['pipe', 'inherit', 'inherit'] });
  const NF = Math.ceil(TOTAL * FPS), t0 = Date.now();
  // render the very first frame first, so the loop can dissolve back into it
  for (let f = 0; f < NF; f++) {
    await composite(f / FPS);
    const buf = Buffer.from(g.getImageData(0, 0, W, H).data.buffer);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 60 === 0) console.log(`frame ${f}/${NF}  ${((Date.now() - t0) / (f + 1)).toFixed(0)} ms/frame`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); srv.close();

  // ---------- audio: voices + comedy bed + sfx ----------
  const SFX = require(path.join(E, 'sfx.cjs'));
  const events = [];
  shots.forEach((s, i) => { if (i > 0) events.push({ name: 'swish', t: Math.max(0, s.start - 0.12), vol: 1 }); if (s.hit) events.push({ name: 'sub', t: s.start, vol: 1 }); (s.sfx || []).forEach(([name, t, vol = 1]) => events.push({ name, t, vol })); });
  FREEZES.forEach(z => events.push({ name: 'scratch', t: z.t, vol: 1 }));
  (scene.sfx || []).forEach(([name, si, off = 0, vol = 1]) => events.push({ name, t: (si === 'end' ? TOTAL - 1.2 : SENT[si].start) + off, vol }));
  const mixed = path.join(OUT, `ep${n}_audio.wav`);
  SFX.mix({ narration: AUDIO, lead: LEAD, total: TOTAL, bed: scene.bed || 'drone', events, out: mixed });
  const final = path.join(OUT, `ep${n}-3d-${S.slug}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vid, '-i', mixed, '-c:v', 'copy', '-af', 'alimiter=limit=0.84', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final]);
  fs.unlinkSync(vid); fs.unlinkSync(mixed);
  console.log('rendered', final, TOTAL.toFixed(1) + 's', ((Date.now() - t0) / 1000).toFixed(0) + 's');
})();
