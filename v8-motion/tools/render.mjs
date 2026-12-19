// Deterministic frame renderer: node tools/render.mjs [workers=4] [start=0] [end=1799]
// Resumable (skips existing frames). Each frame is a pure function of its frame number.
import { chromium } from 'playwright'; import { serve } from './serve.mjs'; import fs from 'node:fs';
const [workers = 4, start = 0, end = 1799] = process.argv.slice(2).map(Number);
const dir = new URL('../out/frames/', import.meta.url).pathname;
const { url } = await serve();
const t0 = Date.now(); let done = 0;
const run = async (wi) => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await p.goto(url + '/index.html'); await p.waitForFunction(() => window.init); await p.evaluate(() => window.init(1080, 1920));
  for (let f = start + wi; f <= end; f += workers) {
    const file = `${dir}f_${String(f).padStart(4, '0')}.png`; if (fs.existsSync(file)) { done++; continue; }
    await p.evaluate((f) => window.renderFrame(f), f);
    await p.locator('canvas').screenshot({ path: file + '.tmp', type: 'png' }); fs.renameSync(file + '.tmp', file); done++;
    if (done % 20 === 0) console.log(`${done}/${end - start + 1} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s, last=${f}`);
  }
  await b.close();
};
await Promise.all(Array.from({ length: workers }, (_, i) => run(i)));
console.log('RENDER COMPLETE', ((Date.now() - t0) / 1000).toFixed(0) + 's'); process.exit(0);
