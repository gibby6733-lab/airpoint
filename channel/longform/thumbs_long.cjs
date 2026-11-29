// 16:9 covers for the long videos. Usage: node thumbs_long.cjs <outdir>
process.env.LONGFORM = '1';
const C = require('../shorts/engine/core.cjs'); const { W, H, g, canvas } = C;
const SC = require('./longscenes.cjs'); const fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2] || 'thumbnails'); fs.mkdirSync(OUT, { recursive: true });
const X = SC._;
const SPEC = [
 { n: 1, l1: 'HE WAS', l2: 'ABOVE ME', slug: 'shark-tunnel-full-story', draw: T => { X.tunnelH(T, { night: 1 }); C.fig({ x: 1480, y: 520, s: 1.5, kind: 'zombie', pose: 'arms_up', face: 'zombie', eyeGlow: '#ff3b3b', look: [0, 1], bodyCol: '#2a3a5a', extra: (hd) => { C.rect(hd[0] - 48, hd[1] - 74, 96, 26, '#1a2a4a'); } }); C.fig({ x: 1180, y: 1000, s: 1.8, ...X.HERO('#2a7a8a', { lampOn: true }), pose: 'scared', face: 'terrified', look: [1, -1] }); } },
 { n: 2, l1: '5 NIGHTS', l2: 'IN THE SNOW', slug: 'snow-cave-five-nights', draw: T => { X.caveCut(T, { hero: false, hand: 0.85 }); C.fig({ x: 1440, y: 900, s: 1.5, ...X.HERO('#c0392b', { lampOn: true }), pose: 'scared', face: 'terrified', look: [-1, -1] }); } }];
for (const s of SPEC) {
  C.setTime(6);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(1300, 540); g.scale(1.12, 1.12); g.translate(-1300, -540); s.draw(6); g.restore();
  C.vignette(0.6, 500);
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(820, 0); g.lineTo(700, H); g.lineTo(0, H); g.fill();
  C.textBox(s.l1, 390, 340, 170, '#ffffff', '#000', 24, 'Anton', 'center', 780); C.textBox(s.l2, 390, 560, 150, '#ffd23f', '#000', 24, 'Anton', 'center', 780);
  g.fillStyle = '#e02424'; g.beginPath(); g.roundRect(140, 780, 500, 110, 22); g.fill(); C.textBox('FULL STORY', 390, 836, 76, '#fff', '#000', 0, 'Anton');
  const f = path.join(OUT, `long0${s.n}-${s.slug}`); fs.writeFileSync(f + '_1920.png', canvas.toBuffer('image/png'));
  require('child_process').execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f + '_1920.png', '-vf', 'scale=1280:720', f + '.png']); fs.unlinkSync(f + '_1920.png');
}
console.log('covers done');
