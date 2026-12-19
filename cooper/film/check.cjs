const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.resolve(process.env.PAGE || 'index.html') + (process.env.QS ? '?' + process.env.QS.replace(/^&/,'') : '')); await p.evaluate(() => window.READY);
  const res = await p.evaluate(() => { const out = []; for (const sc of window.SCENES) { const T = [sc.from + 0.05, (sc.from + sc.to) / 2, sc.to - 0.05]; for (const t of T) { try { window.seek(t); } catch (e) { out.push(sc.id + ' @' + t.toFixed(1) + ': ' + e.message); break; } } } return out; });
  console.log(res.length ? res.join('\n') : 'ALL OK'); await b.close();
})();
