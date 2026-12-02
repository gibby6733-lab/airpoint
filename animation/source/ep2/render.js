const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dir = __dirname, mode = process.argv[2] || 'test', DUR = 14.8;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + path.join(dir, 'scene.html')); await p.waitForFunction('window.ready');
  await p.evaluate(j => { ENV = j; }, JSON.parse(fs.readFileSync(path.join(dir, 'env.json'))));
  const times = mode === 'test' ? process.argv.slice(3).map(Number) : [...Array(Math.round(DUR * 30)).keys()].map(i => i / 30);
  fs.mkdirSync(path.join(dir, mode), { recursive: true });
  for (let i = 0; i < times.length; i++) {
    await p.evaluate(t => window.renderFrame(t), times[i]);
    await p.screenshot({ path: path.join(dir, mode, String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 });
    if (i % 90 === 0) console.log('frame', i);
  }
  await b.close();
})();
