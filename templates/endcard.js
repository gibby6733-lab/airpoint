// End card (10 s). ?next=Title text  ?case=03
// Two empty rounded slots for YouTube end-screen elements: left = next video (x 120-880), right = subscribe (x 1040-1800).
const qs = new URLSearchParams(location.search), NEXT = qs.get('next') || 'NEXT CASE FILE', CASE = (qs.get('case') || '').padStart(2, '0');
window.WORDS = [];
const ease = t => 1 - Math.pow(1 - t, 3), cl = t => Math.min(1, Math.max(0, t));
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
window.FILM = { fps: 30, w: 1920, h: 1080, duration: 10, palette: { bgTop: '#1c2a3a', bg: '#0d1520', deep: '#030508', ink: '#efe8d8', dim: '#8c98a3', hot: '#e5483c', num: '#ffc857' }, images: {},
  scenes: [{ id: 'endcard', at: 0, draw(k, s) {
    const x = k.x, T = s.t; x.fillStyle = '#05080c'; x.fillRect(0, 0, 1920, 1080);
    const g = x.createRadialGradient(960, 540, 80, 960, 540, 1000); g.addColorStop(0, 'rgba(34,52,74,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 1920, 1080);
    const f = Math.floor(T * 24); x.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 200; i++) x.fillRect(k.rnd(i + f * 13) * 1920, k.rnd(i + f * 29 + 7) * 1080, 2, 2);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const h = ease(cl(T / 0.5)); x.globalAlpha = h; x.font = '900 64px "Inter","Arial Black",sans-serif'; x.fillStyle = '#efe8d8'; x.fillText('THE HUNT CONTINUES', 960, 130);
    x.fillStyle = '#e5483c'; x.fillRect(960 - 220 * h, 175, 440 * h, 4); x.globalAlpha = 1;
    // slots
    [[120, 'WATCH NEXT', 0.4], [1040, 'SUBSCRIBE', 0.7]].forEach(([sx, label, d], i) => {
      const a = ease(cl((T - d) / 0.5)), off = (1 - a) * 60; x.globalAlpha = a;
      rr(x, sx, 260 + off, 760, 428, 22); x.fillStyle = 'rgba(8,14,22,.85)'; x.fill();
      x.setLineDash([18, 12]); x.lineWidth = 3; x.strokeStyle = i ? 'rgba(229,72,60,.9)' : 'rgba(255,200,87,.9)'; x.stroke(); x.setLineDash([]);
      x.font = '800 30px "Inter",Arial,sans-serif'; x.fillStyle = i ? '#e5483c' : '#ffc857'; x.fillText(label, sx + 380, 735 + off);
    });
    x.globalAlpha = ease(cl((T - 1) / 0.5));
    x.font = '900 44px "Inter","Arial Black",sans-serif'; x.fillStyle = '#efe8d8'; x.fillText(NEXT.toUpperCase(), 500, 820);
    x.font = '700 36px "Inter",Arial,sans-serif'; x.fillStyle = '#efe8d8'; x.fillText('NEW CASE FILE EVERY WEEK', 1420, 790); x.fillStyle = '#8c98a3'; x.font = '600 28px "Inter",Arial,sans-serif'; x.fillText('Subscribe so you never miss one', 1420, 840);
    x.globalAlpha = 1;
    // pulsing arrow under subscribe
    const p = 0.5 + 0.5 * Math.sin(T * 5); x.fillStyle = `rgba(255,200,87,${0.5 + 0.5 * p})`; x.font = '900 40px Arial'; x.fillText('TURN ON THE BELL', 1420, 930 + p * 6);
    x.fillStyle = 'rgba(239,232,216,.35)'; x.font = '600 22px "Inter",Arial,sans-serif'; x.fillText("WORLD'S MOST WANTED", 960, 1040);
    const fo = cl((T - 9.6) / 0.4); x.fillStyle = `rgba(0,0,0,${fo})`; x.fillRect(0, 0, 1920, 1080);
    const v = x.createRadialGradient(960, 540, 420, 960, 540, 1150); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = v; x.fillRect(0, 0, 1920, 1080);
  } }] };
