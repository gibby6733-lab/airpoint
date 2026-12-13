// Resolves a scene (scene file + environment + character sheets) into one renderable object and computes its status.
import { createRequire } from 'node:module';
import { all, get, J, sha, setting } from './db.mjs';
import { latest, listFiles } from './files.mjs';
const require = createRequire(import.meta.url);
export const Engine = require('../public/engine/engine.cjs');

export function projectRow(pid) { const p = get('SELECT * FROM projects WHERE id=?', pid); if (!p) return null; return { ...p, skill_ids: J(p.skill_ids, []), settings: J(p.settings, {}) }; }
export function projectSettings(pid) { const p = projectRow(pid); return Object.assign({ width: 960, height: 540, fps: 15 }, p ? p.settings : {}); }

export function sceneIds(pid) {
  const rows = listFiles(pid, 'scenes/').filter((f) => /^scenes\/[^/]+\.json$/.test(f.path));
  const items = rows.map((r) => { const o = J(latest(pid, r.path).content, {}); return { id: r.path.replace(/^scenes\/|\.json$/g, ''), order: typeof o.order === 'number' ? o.order : 9999 }; });
  return items.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id)).map((i) => i.id);
}

export function resolveScene(pid, id) {
  const f = latest(pid, `scenes/${id}.json`);
  if (!f) return { scene: null, sheets: {}, hash: null, missing: [`scenes/${id}.json`] };
  const base = J(f.content, null); const missing = [];
  if (!base) return { scene: null, sheets: {}, hash: null, missing: [`scenes/${id}.json (unreadable)`] };
  let env = {};
  if (base.environment) {
    const e = latest(pid, `environments/${base.environment}.json`);
    if (e) env = J(e.content, {}); else missing.push(`environments/${base.environment}.json`);
  } else missing.push('scene has no "environment" reference');
  const scene = Object.assign({}, env, base);
  scene.background = base.background || env.background;
  scene.lighting = base.lighting || env.lighting;
  scene.props = [...(env.props || []), ...(base.props || [])];
  scene.foreground = [...(env.foreground || []), ...(base.foreground || [])];
  const sheets = {};
  for (const c of scene.characters || []) {
    if (sheets[c.ref]) continue;
    const s = latest(pid, `characters/${c.ref}.json`);
    if (s) sheets[c.ref] = J(s.content, {}); else missing.push(`characters/${c.ref}.json`);
  }
  const st = projectSettings(pid);
  const hash = sha(JSON.stringify({ scene, sheets, w: st.width, h: st.height, fps: st.fps }));
  return { scene: JSON.parse(JSON.stringify(scene)), sheets, hash, missing, sceneVersion: f.version };
}

/** draft | unrendered | rendering | qc_pending | failed_qc | passed */
export function sceneStatus(pid, id) {
  const rs = resolveScene(pid, id);
  if (!rs.scene) return { status: 'missing', hash: null };
  const rows = all('SELECT * FROM renders WHERE project_id=? AND scene_id=? AND kind=? ORDER BY created_at DESC', pid, id, 'scene');
  const cur = rows.find((r) => r.spec_hash === rs.hash);
  if (rs.missing.length) return { status: 'draft', hash: rs.hash, missing: rs.missing };
  if (!cur) return { status: 'unrendered', hash: rs.hash, stale: rows.length > 0 };
  if (cur.status === 'queued' || cur.status === 'running') return { status: 'rendering', hash: rs.hash, render: cur };
  if (cur.status !== 'done') return { status: 'unrendered', hash: rs.hash, render: cur, renderError: cur.error };
  const qc = get('SELECT * FROM qc_reports WHERE render_id=? ORDER BY created_at DESC', cur.id);
  if (!qc) return { status: 'qc_pending', hash: rs.hash, render: cur };
  return { status: qc.status === 'pass' ? 'passed' : 'failed_qc', hash: rs.hash, render: cur, qc };
}
