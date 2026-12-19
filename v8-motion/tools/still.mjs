// usage: node tools/still.mjs out.png frames(comma) [scale] [az el lens dist tx ty tz]
import { chromium } from 'playwright'; import { serve } from './serve.mjs';
const [out, frame = '0', scale = '0.5', ...cam] = process.argv.slice(2); const sc = +scale;
const { server, url } = await serve();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const W = Math.round(1080 * sc), H = Math.round(1920 * sc);
const p = await b.newPage({ viewport: { width: W, height: H } });
p.on('console', (m) => console.log('[page]', m.text())); p.on('pageerror', (e) => console.log('[pageerror]', e.message));
await p.goto(url + '/index.html'); await p.waitForFunction(() => window.init, null, { timeout: 30000 });
const t0 = Date.now();
const info = await p.evaluate(([W, H]) => window.init(W, H), [W, H]); console.log('init', JSON.stringify(info), (Date.now() - t0) + 'ms');
const ov = cam.length >= 7 ? { az: +cam[0], el: +cam[1], lens: +cam[2], dist: +cam[3], tg: [+cam[4], +cam[5], +cam[6]] } : undefined;
for (const f of frame.split(',')) {
  const t1 = Date.now(); const r = await p.evaluate(([f, ov]) => window.renderFrame(f, ov), [+f, ov]); console.log('render', JSON.stringify(r), (Date.now() - t1) + 'ms');
  await p.locator('canvas').screenshot({ path: frame.includes(',') ? out.replace('.png', `_${f}.png`) : out });
}
await b.close(); server.close();
