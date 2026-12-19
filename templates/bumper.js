// Case-file bumper (3 s). Same every video. ?case=02
const qs = new URLSearchParams(location.search), CASE = (qs.get('case') || '01').padStart(2, '0');
window.WORDS = [];
const ease = t => 1 - Math.pow(1 - t, 3);
window.FILM = { fps: 30, w: 1920, h: 1080, duration: 3, palette: { bgTop: '#1c2a3a', bg: '#0d1520', deep: '#030508', ink: '#efe8d8', dim: '#8c98a3', hot: '#e5483c', num: '#ffc857' }, images: {},
  scenes: [{ id: 'bumper', at: 0, draw(k, s) {
    const x = k.x, T = s.t; x.fillStyle = '#05080c'; x.fillRect(0, 0, 1920, 1080);
    const g = x.createRadialGradient(960, 540, 60, 960, 540, 900); g.addColorStop(0, 'rgba(40,60,84,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 1920, 1080);
    // scan lines + grain
    const f = Math.floor(T * 24); x.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 220; i++) x.fillRect(k.rnd(i + f * 13) * 1920, k.rnd(i + f * 29 + 7) * 1080, 2, 2);
    // folder tab / case file frame draws in
    const fr = ease(Math.min(1, T / 0.5)); x.strokeStyle = 'rgba(239,232,216,.8)'; x.lineWidth = 3;
    const w = 1560 * fr, h = 480 * fr; x.strokeRect(960 - w / 2, 540 - h / 2, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const a1 = Math.min(1, Math.max(0, (T - 0.45) / 0.25));
    x.globalAlpha = a1; x.font = '900 110px "Inter","Arial Black",sans-serif'; x.fillStyle = '#efe8d8'; x.fillText("WORLD'S MOST WANTED", 960, 480);
    x.fillStyle = '#e5483c'; x.fillRect(960 - 380 * ease(Math.min(1, (T - 0.6) / 0.4)), 545, 760 * ease(Math.min(1, (T - 0.6) / 0.4)), 4);
    // stamp
    const a2 = Math.min(1, Math.max(0, (T - 1.25) / 0.12)), sc = 1 + (1 - a2) * 0.9;
    x.globalAlpha = a2; x.save(); x.translate(960, 640); x.rotate(-0.04); x.scale(sc, sc);
    x.font = '900 84px "Inter","Arial Black",sans-serif'; x.fillStyle = '#ffc857'; x.fillText('CASE FILE #' + CASE, 0, 0); x.restore();
    x.globalAlpha = 1; if (T > 1.25 && T < 1.4) { x.fillStyle = `rgba(255,244,220,${0.3 * (1 - (T - 1.25) / 0.15)})`; x.fillRect(0, 0, 1920, 1080); }
    // fade out
    const fo = Math.max(0, (T - 2.65) / 0.35); x.fillStyle = `rgba(0,0,0,${fo})`; x.fillRect(0, 0, 1920, 1080);
    // vignette
    const v = x.createRadialGradient(960, 540, 420, 960, 540, 1150); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = v; x.fillRect(0, 0, 1920, 1080);
  } }] };
