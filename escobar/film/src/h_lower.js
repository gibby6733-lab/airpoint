// Name / date lower-thirds. Resolved once from window.WORDS by phrase (letters only), in order.
const LT_ITEMS = [
  ['You are Pablo Escobar', 'PABLO ESCOBAR', 'MEDELLÍN CARTEL · JULY 1992'],
  ['the Moncada brothers', 'THE MONCADA BROTHERS', 'CARTEL ASSOCIATES'],
  ['César Gaviria', 'CÉSAR GAVIRIA', 'PRESIDENTIAL CANDIDATE'],
  ['called the Search Bloc', 'THE SEARCH BLOC', 'COLOMBIAN POLICE TASK FORCE'],
  ['called Centra Spike', 'CENTRA SPIKE', 'U.S. ARMY SIGNALS UNIT'],
  ['call themselves Los Pepes', 'LOS PEPES', 'PERSECUTED BY PABLO ESCOBAR · 1993'],
  ['the second of December', 'DECEMBER 2, 1993', 'MEDELLÍN, COLOMBIA'],
  ['nicknamed El Limón', 'EL LIMÓN', 'YOUR BODYGUARD'],
];
let LTR = null;
const ltNorm = s => s.toLowerCase().replace(/[^a-zà-ÿ]/g, '');
const ltResolve = () => {
  LTR = []; const W = window.WORDS || []; let from = 0;
  for (const [ph, name, sub] of LT_ITEMS) {
    const pw = ph.split(/\s+/).map(ltNorm);
    for (let i = from; i < W.length; i++) {
      if (pw.every((p, j) => W[i + j] && ltNorm(W[i + j].w) === p)) { LTR.push({ t: W[i + pw.length - 1].s, name, sub }); from = i + pw.length; break; }
    }
  }
};
const lowerThird = (k, s) => {
  if (!LTR) ltResolve();
  const L = LTR.find(a => s.T >= a.t - 0.1 && s.T < a.t + 3.6); if (!L) return;
  const t = s.T - (L.t - 0.1), dur = 3.7, x = k.x;
  const inn = k.ease(k.clamp(t / 0.45)), out = k.ease(k.clamp((dur - t) / 0.4)), v = Math.min(inn, out);
  const bx = 90, by = 790, w = 640, h = 118, off = (1 - v) * -(w + 120);
  x.save(); x.translate(off, 0);
  x.fillStyle = 'rgba(6,10,16,.82)'; x.fillRect(bx, by, w, h);
  x.fillStyle = '#e5483c'; x.fillRect(bx, by, 8, h);
  x.fillStyle = 'rgba(255,200,87,.9)'; x.fillRect(bx + 8, by + h - 3, w * k.ease(k.clamp(t / 0.9)), 3);
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.font = '900 46px "Inter","Segoe UI",Arial,sans-serif'; x.fillStyle = '#efe8d8'; x.fillText(L.name, bx + 30, by + 56);
  x.font = '700 24px "Inter","Segoe UI",Arial,sans-serif'; x.fillStyle = '#ffc857'; x.fillText(L.sub, bx + 30, by + 94);
  x.restore();
};
