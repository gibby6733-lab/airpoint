// Pondhurst Geese shared pieces: logos, cast, Gerald the goose, roster card, backdrop helpers.
// Load order in an episode: core.js, hockey.js, geese.js, then the episode script (defines TEAM, then `const CAST = makeCast();`).
function gooseHead(k) { // goose head + neck, centered at 0,0 in logo space
  ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.moveTo(-20 * k, 90 * k); ctx.quadraticCurveTo(-40 * k, 10 * k, -6 * k, -40 * k); ctx.lineTo(26 * k, -30 * k); ctx.quadraticCurveTo(0, 20 * k, 22 * k, 90 * k); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(8 * k, -50 * k, 40 * k, 32 * k, -.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-4 * k, -36 * k, 22 * k, 12 * k, -.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#f4a261'; ctx.beginPath(); ctx.moveTo(40 * k, -62 * k); ctx.lineTo(92 * k, -48 * k); ctx.lineTo(40 * k, -36 * k); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(20 * k, -62 * k, 9 * k, 0, 7); ctx.fill(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(23 * k, -62 * k, 5 * k, 0, 7); ctx.fill();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(4 * k, -80 * k); ctx.lineTo(34 * k, -72 * k); ctx.stroke(); // angry brow
}
function gooseLogo(x, y, r) {
  ctx.save(); ctx.translate(x, y); const k = r / 100;
  ctx.fillStyle = '#2f6f4f'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#f4a261'; ctx.lineWidth = r * .1; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * .95, 0, 7); ctx.clip();
  ctx.strokeStyle = '#c9a36b'; ctx.lineWidth = 12 * k; ctx.beginPath(); ctx.moveTo(-80 * k, 80 * k); ctx.lineTo(60 * k, -60 * k); ctx.stroke(); // hockey stick behind
  ctx.fillStyle = '#c9a36b'; ctx.beginPath(); ctx.moveTo(-80 * k, 80 * k); ctx.lineTo(-40 * k, 88 * k); ctx.lineTo(-36 * k, 74 * k); ctx.lineTo(-74 * k, 68 * k); ctx.fill();
  ctx.translate(-8 * k, 14 * k); gooseHead(k * .95);
  ctx.restore(); ctx.restore();
}
function walrusLogo(x, y, r) {
  ctx.save(); ctx.translate(x, y); const k = r / 100;
  ctx.fillStyle = '#5c3d2e'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#e9d8a6'; ctx.lineWidth = r * .1; ctx.stroke();
  ctx.fillStyle = '#a47551'; ctx.beginPath(); ctx.ellipse(0, -6 * k, 66 * k, 58 * k, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-22 * k, 20 * k); ctx.lineTo(-30 * k, 92 * k); ctx.lineTo(-10 * k, 24 * k); ctx.fill(); ctx.beginPath(); ctx.moveTo(22 * k, 20 * k); ctx.lineTo(30 * k, 92 * k); ctx.lineTo(10 * k, 24 * k); ctx.fill();
  ctx.fillStyle = '#c49a6c'; ctx.beginPath(); ctx.ellipse(-20 * k, 14 * k, 24 * k, 18 * k, 0, 0, 7); ctx.ellipse(20 * k, 14 * k, 24 * k, 18 * k, 0, 0, 7); ctx.fill();
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(-24 * k, -26 * k, 7 * k, 0, 7); ctx.arc(24 * k, -26 * k, 7 * k, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, 0, 10 * k, 7 * k, 0, 0, 7); ctx.fill();
  ctx.restore();
}
function grizzlyLogo(x, y, r) {
  ctx.save(); ctx.translate(x, y); const k = r / 100;
  ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#f1f1f1'; ctx.lineWidth = r * .1; ctx.stroke();
  ctx.fillStyle = '#6b4226'; ctx.beginPath(); ctx.arc(-48 * k, -48 * k, 24 * k, 0, 7); ctx.arc(48 * k, -48 * k, 24 * k, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 4 * k, 66 * k, 60 * k, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#c49a6c'; ctx.beginPath(); ctx.ellipse(0, 26 * k, 30 * k, 22 * k, 0, 0, 7); ctx.fill();
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.ellipse(0, 16 * k, 12 * k, 8 * k, 0, 0, 7); ctx.fill();
  ctx.lineWidth = 6 * k; ctx.strokeStyle = C.ink; ctx.beginPath(); ctx.moveTo(-36 * k, -22 * k); ctx.lineTo(-14 * k, -12 * k); ctx.moveTo(36 * k, -22 * k); ctx.lineTo(14 * k, -12 * k); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-12 * k, 36 * k); ctx.lineTo(-6 * k, 48 * k); ctx.lineTo(0, 36 * k); ctx.lineTo(6 * k, 48 * k); ctx.lineTo(12 * k, 36 * k); ctx.fill();
  ctx.restore();
}
function makeCast() {
  const GEESE = { jersey: TEAM.c1, trim: TEAM.c2, socks: TEAM.c1, helmet: TEAM.c1 };
  const WAL = { jersey: '#5c3d2e', trim: '#e9d8a6', socks: '#5c3d2e', helmet: '#e9d8a6', cage: true, stickCol: '#3a2a20', stickAccent: '#e9d8a6' };
  return { GEESE, WAL,
  slick: { ...GEESE, num: 9, skin: '#ffdbac', tall: 1.08, wide: .92, face: 'happy' },
  linda: { ...GEESE, num: 44, skin: '#f1c27d', hair: '#cfcfcf', wide: 1, face: 'angry' },
  tank: { ...GEESE, num: 17, skin: '#8d5524', wide: 1.35, tall: .92, face: 'happy' },
  moose: { jersey: TEAM.c1, trim: TEAM.c2, num: 1, skin: '#c68642', pads: 'cushion', maskCol: TEAM.c1, bigBrows: true },
  w19: { ...WAL, num: 19, skin: '#e0ac69', face: 'angry' }, w5: { ...WAL, num: 5, skin: '#ffdbac', face: 'angry', wide: 1.15 }, w11: { ...WAL, num: 11, skin: '#c68642', face: 'angry' },
  wg: { jersey: '#5c3d2e', trim: '#e9d8a6', num: 30, skin: '#e0ac69', padCol: '#e9d8a6', maskCol: '#e9d8a6' },
  };
}
const sec = (scene, key) => { const L = sceneLine(scene); return wordP(scene, key) * (L.end - L.start); };
const durOf = scene => { const L = sceneLine(scene); return L.end - L.start; };
// a real goose (Gerald). feet at 0,0, ~200px tall at s=1
function goose(x, y, s = 1, t = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); shadowBlob(0, 2, 60 * s, .25); ctx.scale(s * (o.flip ? -1 : 1), s);
  const wad = o.walk ? Math.sin(t * 16) : 0;
  oline(4);
  ctx.strokeStyle = '#f4a261'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, -50); ctx.lineTo(-14 + wad * 12, 0); ctx.moveTo(14, -50); ctx.lineTo(16 - wad * 12, 0); ctx.stroke();
  ctx.fillStyle = '#f4a261'; ctx.beginPath(); ctx.ellipse(-8 + wad * 12, 2, 16, 6, 0, 0, 7); ctx.ellipse(24 - wad * 12, 2, 16, 6, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.rotate(wad * .06); oline(5);
  ctx.fillStyle = '#8d8478'; ctx.beginPath(); ctx.ellipse(0, -80, 70, 42, -.1, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2efe9'; ctx.beginPath(); ctx.ellipse(10, -62, 50, 20, -.1, 0, 7); ctx.fill();
  ctx.fillStyle = '#5f574d'; ctx.beginPath(); ctx.ellipse(-16, -88, 46, 22, -.25 + (o.flap ? Math.sin(t * 30) * .5 : 0), 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.moveTo(-78, -82); ctx.lineTo(-104, -102); ctx.lineTo(-66, -98); ctx.fill();
  const neckA = o.honk ? -.3 + Math.sin(t * 20) * .1 : 0;
  ctx.save(); ctx.translate(42, -100); ctx.rotate(neckA);
  ctx.fillStyle = '#1b1b1b'; rr(-10, -100, 22, 104, 11); ctx.fill(); ctx.beginPath(); ctx.ellipse(12, -106, 26, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(4, -98, 13, 7, -.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#f4a261'; oline(3); ctx.beginPath(); ctx.moveTo(30, -114); ctx.lineTo(64, -106 - (o.honk ? 8 : 0)); ctx.lineTo(32, -104); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (o.honk) { ctx.beginPath(); ctx.moveTo(30, -102); ctx.lineTo(60, -92); ctx.lineTo(32, -98); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(18, -114, 6, 0, 7); ctx.fill(); ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(20, -114, 3.5, 0, 7); ctx.fill();
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(8, -127); ctx.lineTo(28, -120); ctx.stroke();
  if (o.stick) { ctx.save(); ctx.translate(54, -104); ctx.rotate(.5); ctx.scale(.55, .55); limb(0, -40, 0, 180, 10, PAL.black); oline(4); ctx.fillStyle = PAL.black; ctx.beginPath(); ctx.moveTo(-6, 172); ctx.lineTo(60, 182); ctx.quadraticCurveTo(70, 192, 60, 198); ctx.lineTo(-6, 192); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  if (o.puck) { ctx.save(); ctx.translate(66, -100); ctx.scale(.8, .8); hpuck(0, 0); ctx.restore(); }
  ctx.restore(); ctx.restore(); ctx.restore();
}
function bigStick(x, y, a, s) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s); limb(0, 0, 0, 220, 10, PAL.black); ctx.strokeStyle = '#fff'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 24); ctx.stroke();
  ctx.strokeStyle = TEAM.c2; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 120); ctx.lineTo(0, 145); ctx.stroke();
  oline(4); ctx.fillStyle = PAL.black; ctx.beginPath(); ctx.moveTo(-6, 212); ctx.lineTo(70, 220); ctx.quadraticCurveTo(84, 230, 72, 238); ctx.lineTo(-6, 232); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(14, 218, 30, 14); ctx.restore(); }
// roster card that shows the hockey version of a character
function hockeyRoster(t, u, p, d) {
  drawStadium(t); dim(.4);
  const k = eOut(seg(u, 0, .3)); const x = lerp(W + 600, W / 2, k);
  withT(x, 900, 1, -.04 + (1 - k) * .3, () => {
    shadowOn(30, 16); ctx.fillStyle = C.yellow; rr(-380, -560, 760, 1060, 40); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = C.ink; ctx.lineWidth = 10; ctx.stroke();
    ctx.fillStyle = C.sky2; rr(-340, -520, 680, 640, 26); ctx.fill(); ctx.fillStyle = PAL.ice; ctx.fillRect(-340, 20, 680, 100);
    ctx.save(); rr(-340, -520, 680, 640, 26); ctx.clip(); d.draw(t, p); ctx.restore();
    ctx.fillStyle = C.ink; rr(-340, 140, 680, 120, 20); ctx.fill(); txt(d.name, 0, 200, 86, '#fff'); txt(d.pos, 0, 305, 50, TEAM.c1);
    const sk = seg(p, .35, .5); ctx.save(); ctx.globalAlpha = sk; ctx.fillStyle = '#fff'; rr(-330, 350, 660, 120, 24); ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.stroke();
    txt(d.stat, -310, 410, 44, C.ink, { align: 'left', weight: 800 }); txt(d.val, 310, 410, d.val.length > 8 ? 46 : 60, C.red, { align: 'right' }); ctx.restore();
  });
  txt(d.title || 'NEW SIGNING', W / 2, 270, 70, '#fff', { stroke: 10 });
}
function drawStadium(t, o = {}) { pondBackdrop(t, { excite: o.excite || 0, snowmanDmg: o.snowmanDmg }); }
const NETL = () => [-HK.NET_X, HK.CENTER_Y + 30], NETR = () => [HK.NET_X, HK.CENTER_Y + 30];
// where the blade of a skater is in world space (carry pose)
const bladeAt = (x, y, dir, s = 1, extra = 0) => [x + dir * (92 + extra) * s * (.9 + .1 * y / HK.DEPTH), y - 2];
