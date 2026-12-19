import { chromium } from 'playwright';
import { serve } from './serve.mjs';
const { server, url } = await serve();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
p.on('pageerror', (e) => console.log('pageerror:', e.message));
for (const n of (process.argv[2] ?? '50,200').split(',')) {
  await p.goto(`${url}/tools/bench.html?n=${n}`);
  await p.waitForFunction(() => window.RESULT, null, { timeout: 180000 });
  const r = await p.evaluate(() => window.RESULT);
  console.log(`objects=${n}`, JSON.stringify(r));
}
await b.close(); server.close();
