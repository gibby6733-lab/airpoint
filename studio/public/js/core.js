import { icon } from './icons.js';
export const ACT = {};
export const S = { page: 'overview', pid: localStorage.getItem('pid') || null, data: {}, panel: null, sel: {} };
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export async function api(path, opts = {}) {
  const r = await fetch('/api' + path, { method: opts.method || 'GET', headers: opts.body ? { 'content-type': 'application/json' } : {}, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || r.statusText); return j;
}
export function toast(msg, err) { const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.remove(), err ? 7000 : 3500); }
export const ago = (ts) => { if (!ts) return ''; const s = Math.max(0, (Date.now() - ts) / 1000); if (s < 10) return 'just now'; if (s < 60) return Math.floor(s) + 's ago'; if (s < 3600) return Math.floor(s / 60) + 'm ago'; if (s < 86400) return Math.floor(s / 3600) + 'h ago'; return Math.floor(s / 86400) + 'd ago'; };
export const clock = (ts) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export const pct = (v) => Math.round((v || 0) * 100) + '%';
export const bytes = (n) => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : n > 1e3 ? (n / 1e3).toFixed(1) + ' KB' : n + ' B';
export const statusChip = (s) => { const m = { running: 'green', draft: 'gray', paused: 'amber', stopped: 'red', stalled: 'red', awaiting_approval: 'blue', completed: 'green', passed: 'green', failed_qc: 'red', failed: 'red', rendering: 'amber', qc_pending: 'amber', unrendered: 'gray', done: 'green', queued: 'gray', blocked: 'red', cancelled: 'gray' }; return `<span class="chip ${m[s] || ''}">${esc(String(s).replace(/_/g, ' '))}</span>`; };
export function modal(html, wide) { const m = $('#modal'); m.innerHTML = `<div class="modal ${wide ? 'wide' : ''}">${html}</div>`; m.classList.add('open'); m.onclick = (e) => { if (e.target === m) closeModal(); }; }
export function closeModal() { const m = $('#modal'); m.classList.remove('open'); m.innerHTML = ''; }
export const roleIcon = (r) => ({ director: 'crown', script: 'script', character: 'user', animation: 'run', environment: 'cube', qc: 'shield', editor: 'film' }[r] || 'bot');
export const ROLE_COLORS = { director: '#a855f7', script: '#38bdf8', character: '#34d399', animation: '#f97316', environment: '#fbbf24', qc: '#f43f5e', editor: '#8b5cf6', renderer: '#8b5cf6', user: '#a78bfa', system: '#8d86ad' };
export const roleName = (r) => ({ director: 'Director Agent', script: 'Script Agent', character: 'Character Agent', animation: 'Animation Agent', environment: 'Environment Agent', qc: 'Quality Control', editor: 'Editing & Rendering', renderer: 'Renderer', user: 'You', system: 'System' }[r] || r);
export function fileInput(accept, multiple, dir) { return new Promise((res) => { const i = document.createElement('input'); i.type = 'file'; if (multiple) i.multiple = true; if (dir) i.webkitdirectory = true; if (accept) i.accept = accept; i.onchange = () => res([...i.files]); i.click(); }); }
export const b64 = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(file); });
export const lineChart = (vals, w = 300, h = 46, color = '#a78bfa') => { if (!vals || vals.length < 2) return ''; const mn = Math.min(...vals), mx = Math.max(...vals), rg = mx - mn || 1; const pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - 4 - ((v - mn) / rg) * (h - 8)).toFixed(1)}`); return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="1.6"/></svg>`; };
export { icon };
