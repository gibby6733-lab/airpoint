// node render.cjs --scenes              -> prints every scene with its start and end time
// node render.cjs --stills              -> out/sheet_1.jpg ..., one still per scene, 12 per sheet
// node render.cjs --stills 2,8,15       -> a sheet of those seconds
// node render.cjs --from 60 --to 75     -> out/part.mp4, a short piece with sound
// node render.cjs [--workers 4]         -> out/video.mp4
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf('--' + n); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const outDir = process.env.OUT ? path.resolve(process.env.OUT) : path.join(__dirname, 'out');
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: +(process.env.VW || 1920), height: +(process.env.VH || 1080) }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pathToFileURL(path.join(__dirname, process.env.PAGE || 'index.html')).href + '?render=1' + (process.env.QS || ''));
    await page.evaluate(() => window.READY).catch(e => errors.push(e.message));
    if (errors.length) throw new Error(errors.join('\n'));
    return page;
  };
  const frame = async (page, t) => { await page.evaluate(s => window.seek(s), t); return page.screenshot({ type: 'jpeg', quality: 100 }); };
  const first = await open();
  const film = await first.evaluate(() => ({ dur: window.DURATION, fps: window.FPS, audio: window.FILM.audio || null, scenes: window.SCENES }));

  if (opt('scenes')) {
    for (const s of film.scenes) console.log(`${s.from.toFixed(2).padStart(8)}  ${(s.to - s.from).toFixed(1).padStart(5)} s  ${s.id}`);
  } else if (opt('stills')) {
    const v = opt('stills');
    const times = v === true ? film.scenes.map(s => s.from + (s.to - s.from) * 0.7) : String(v).split(',').map(Number);
    for (let a = 0, n = 1; a < times.length; a += 12, n++) {
      const part = times.slice(a, a + 12), files = [];
      for (const t of part) { const f = path.join(outDir, `still_${t.toFixed(2)}.jpg`); fs.writeFileSync(f, await frame(first, t)); files.push(f); }
      const graph = files.map((_, i) => `[${i}]scale=640:360[v${i}]`).join(';') + (files.length > 1 ? ';' + files.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % 3) * 640}_${Math.floor(i / 3) * 360}`).join('|')}:fill=black` : ';[v0]null');
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap(f => ['-i', f]), '-filter_complex', graph, path.join(outDir, `sheet_${n}.jpg`)]);
      console.log(`out/sheet_${n}.jpg:`, part.map(t => t.toFixed(1)).join(', '), 's');
    }
  } else {
    const from = Number(opt('from') || 0), to = Math.min(Number(opt('to') || film.dur), film.dur);
    const a = Math.round(from * film.fps), b = Math.round(to * film.fps);
    const n = Math.max(1, Math.min(Number(opt('workers')) || Math.min(4, Math.floor(os.cpus().length / 2)), Math.ceil((b - a) / 60)));
    const size = Math.ceil((b - a) / n), started = Date.now();
    let done = 0;
    const parts = await Promise.all(Array.from({ length: n }, async (_, w) => {
      const page = w ? await open() : first, file = path.join(outDir, `chunk_${w}.mp4`);
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(film.fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '14', '-preset', 'slow', file], { stdio: ['pipe', 'ignore', 'inherit'] });
      const closed = new Promise((ok, no) => ff.on('close', code => code ? no(new Error('ffmpeg failed')) : ok()));
      for (let i = a + w * size; i < Math.min(b, a + (w + 1) * size); i++) {
        if (!ff.stdin.write(await frame(page, i / film.fps))) await new Promise(r => ff.stdin.once('drain', r));
        if (++done % 300 === 0) console.log(`${done}/${b - a} frames, ${(done / ((Date.now() - started) / 1000)).toFixed(0)} per second`);
      }
      ff.stdin.end(); await closed; return file;
    }));
    const list = path.join(outDir, 'chunks.txt'), out = path.join(outDir, opt('from') || opt('to') ? 'part.mp4' : 'video.mp4');
    fs.writeFileSync(list, parts.map(f => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...(film.audio ? ['-ss', String(from), '-i', path.join(__dirname, film.audio), '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-t', String((b - a) / film.fps)] : []), '-c:v', 'copy', '-movflags', '+faststart', out]);
    for (const f of [...parts, list]) fs.unlinkSync(f);
    console.log(`wrote ${out}: ${((b - a) / film.fps).toFixed(1)} s of film in ${((Date.now() - started) / 1000).toFixed(0)} s`);
  }
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
