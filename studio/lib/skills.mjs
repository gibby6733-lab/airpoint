// Skill Library: store, version and parse SKILL.md bundles. Parsed output drives agent prompts AND engine/QC config.
import fs from 'node:fs';
import path from 'node:path';
import { all, get, run, now, uid, J, skillDir } from './db.mjs';
import { emit, changed } from './events.mjs';

const TEXT_EXT = new Set(['.md', '.txt', '.json', '.yaml', '.yml', '.csv', '.toml', '.xml']);
const ASSET_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.mp3', '.wav', '.pdf']);
export const ROLE_IDS = ['director', 'script', 'character', 'animation', 'environment', 'qc', 'editor'];

export function kindOf(p) { const e = path.extname(p).toLowerCase(); return TEXT_EXT.has(e) ? 'text' : ASSET_EXT.has(e) ? 'asset' : 'unsupported'; }

function parseFrontmatter(src) {
  const m = /^---\s*\n([\s\S]*?)\n---\s*\n?/.exec(src);
  if (!m) return { fm: {}, body: src };
  const fm = {};
  for (const line of m[1].split('\n')) {
    const mm = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line.trim()); if (!mm) continue;
    let v = mm[2].trim().replace(/^["']|["']$/g, '');
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    else if (/^-?\d+(\.\d+)?$/.test(v)) v = Number(v);
    else if (v === 'true' || v === 'false') v = v === 'true';
    fm[mm[1]] = v;
  }
  return { fm, body: src.slice(m[0].length) };
}

export function parseSkill(files) {
  const skillMd = files.find((f) => /(^|\/)skill\.md$/i.test(f.path) && f.path.split('/').length <= 2);
  if (!skillMd) throw new Error('No SKILL.md found. A skill bundle must contain a SKILL.md at its root.');
  const src = skillMd.buf.toString('utf8');
  const { fm, body } = parseFrontmatter(src);
  const sections = []; let cur = { heading: 'Overview', level: 1, body: '' };
  for (const line of body.split('\n')) {
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) { if (cur.body.trim() || cur.heading !== 'Overview') sections.push(cur); cur = { heading: h[2].trim(), level: h[1].length, body: '' }; }
    else cur.body += line + '\n';
  }
  sections.push(cur);
  const rules = body.split('\n').filter((l) => /\b(MUST|NEVER|ALWAYS|REQUIRED|DO NOT)\b/.test(l)).map((l) => l.replace(/^[\s>*\-\d.]+/, '').trim()).slice(0, 60);
  const titleLine = /^#\s+(.*)$/m.exec(body);
  const name = fm.name || (titleLine && titleLine[1]) || path.basename(path.dirname(skillMd.path)) || 'Untitled skill';
  const description = fm.description || (sections.find((s) => s.body.trim()) || { body: '' }).body.trim().split('\n')[0].slice(0, 240);
  // Config keys that the engine / QC actually consume.
  const config = {};
  if (fm.fps) config.fps = Math.min(60, Math.max(6, Number(fm.fps)));
  if (typeof fm.resolution === 'string' && /^\d+x\d+$/.test(fm.resolution)) { const [w, h] = fm.resolution.split('x').map(Number); config.width = Math.min(1920, Math.max(320, w)); config.height = Math.min(1080, Math.max(180, h)); }
  if (fm.max_scene_seconds) config.max_scene_seconds = Number(fm.max_scene_seconds);
  if (fm.min_scene_seconds) config.min_scene_seconds = Number(fm.min_scene_seconds);
  if (Array.isArray(fm.required_parts)) config.required_parts = fm.required_parts;
  if (fm.min_ambient) config.min_ambient = Number(fm.min_ambient);
  if (fm.max_qc_rounds) config.max_qc_rounds = Number(fm.max_qc_rounds);
  const agents = Array.isArray(fm.agents) ? fm.agents.filter((a) => ROLE_IDS.includes(a)) : ROLE_IDS.slice();
  return { name: String(name).slice(0, 80), description, frontmatter: fm, sections: sections.map((s) => ({ heading: s.heading, level: s.level, chars: s.body.length, preview: s.body.trim().slice(0, 400) })), rules, config, agents, skillMdPath: skillMd.path };
}

function writeFiles(sid, files) {
  const base = path.join(skillDir(sid), 'files');
  fs.rmSync(base, { recursive: true, force: true });
  run('DELETE FROM skill_files WHERE skill_id=?', sid);
  for (const f of files) {
    const safe = f.path.replace(/\\/g, '/').replace(/^\/+/, '');
    if (safe.split('/').includes('..')) continue;
    const dest = path.join(base, safe); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, f.buf);
    run('INSERT OR REPLACE INTO skill_files(skill_id,path,size,kind) VALUES(?,?,?,?)', sid, safe, f.buf.length, kindOf(safe));
  }
}

/** files: [{path, buf}] — path relative to bundle root */
export function saveSkill(files, replaceId = null) {
  files = files.filter((f) => f.path && f.buf);
  if (files.length > 80) throw new Error('Too many files (max 80 per skill).');
  if (files.reduce((n, f) => n + f.buf.length, 0) > 25 * 1024 * 1024) throw new Error('Skill bundle too large (max 25 MB).');
  const bad = files.filter((f) => kindOf(f.path) === 'unsupported');
  const ok = files.filter((f) => kindOf(f.path) !== 'unsupported');
  // Normalize: if everything lives under one top-level dir, strip it.
  const tops = new Set(ok.map((f) => f.path.split('/')[0]));
  if (tops.size === 1 && ok.every((f) => f.path.includes('/'))) ok.forEach((f) => { f.path = f.path.split('/').slice(1).join('/'); });
  const parsed = parseSkill(ok);
  parsed.skipped = bad.map((f) => f.path);
  const t = now();
  let id = replaceId;
  if (id) {
    const cur = get('SELECT * FROM skills WHERE id=?', id); if (!cur) throw new Error('skill not found');
    // keep the previous version on disk
    const vdir = path.join(skillDir(id), 'versions', 'v' + cur.version); fs.mkdirSync(vdir, { recursive: true });
    const cdir = path.join(skillDir(id), 'files'); if (fs.existsSync(cdir)) fs.cpSync(cdir, vdir, { recursive: true });
    writeFiles(id, ok);
    run('UPDATE skills SET name=?,description=?,version=version+1,agents=?,parsed=?,updated_at=? WHERE id=?', parsed.name, parsed.description, JSON.stringify(parsed.agents), JSON.stringify(parsed), t, id);
    emit(null, 'system', 'skill', `Skill "${parsed.name}" replaced (v${cur.version + 1})`);
  } else {
    id = uid('skill');
    writeFiles(id, ok);
    run('INSERT INTO skills(id,name,description,version,active,agents,parsed,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)', id, parsed.name, parsed.description, 1, 1, JSON.stringify(parsed.agents), JSON.stringify(parsed), t, t);
    emit(null, 'system', 'skill', `Skill "${parsed.name}" uploaded (${ok.length} files)`);
  }
  changed('skills');
  return getSkill(id);
}

export function getSkill(id) {
  const s = get('SELECT * FROM skills WHERE id=?', id); if (!s) return null;
  return { ...s, active: !!s.active, agents: J(s.agents, []), parsed: J(s.parsed, {}), files: all('SELECT path,size,kind FROM skill_files WHERE skill_id=? ORDER BY path', id) };
}
export function listSkills() { return all('SELECT id FROM skills ORDER BY updated_at DESC').map((r) => getSkill(r.id)); }
export function skillFile(id, p) {
  const f = path.join(skillDir(id), 'files', p.replace(/\\/g, '/'));
  if (!f.startsWith(path.join(skillDir(id), 'files')) || !fs.existsSync(f)) return null; return f;
}
export function updateSkillMeta(id, { active, agents }) {
  if (active != null) run('UPDATE skills SET active=? WHERE id=?', active ? 1 : 0, id);
  if (agents) run('UPDATE skills SET agents=? WHERE id=?', JSON.stringify(agents.filter((a) => ROLE_IDS.includes(a))), id);
  changed('skills'); return getSkill(id);
}
export function deleteSkill(id) { run('DELETE FROM skills WHERE id=?', id); run('DELETE FROM skill_files WHERE skill_id=?', id); fs.rmSync(skillDir(id), { recursive: true, force: true }); changed('skills'); }

/** Merge numeric/array config from the project's assigned, active skills (later skills win). */
export function skillConfig(skillIds) {
  const cfg = {};
  for (const id of skillIds || []) { const s = getSkill(id); if (s && s.active) Object.assign(cfg, s.parsed.config || {}); }
  return cfg;
}

/** Text injected into an agent's system prompt. This is how uploaded skills steer real agent behaviour. */
export function skillContextFor(skillIds, role, caps = { main: 14000, extra: 5000, total: 28000 }) {
  const out = []; let total = 0;
  for (const id of skillIds || []) {
    const s = getSkill(id); if (!s || !s.active || !s.agents.includes(role)) continue;
    const dir = path.join(skillDir(id), 'files');
    let main = ''; try { main = fs.readFileSync(path.join(dir, s.parsed.skillMdPath), 'utf8').slice(0, caps.main); } catch {}
    let block = `### SKILL "${s.name}" (v${s.version})\n${main}\n`;
    for (const f of s.files) {
      if (f.kind !== 'text' || /skill\.md$/i.test(f.path)) continue;
      if (total + block.length > caps.total) break;
      try { block += `\n#### Reference file: ${f.path}\n${fs.readFileSync(path.join(dir, f.path), 'utf8').slice(0, caps.extra)}\n`; } catch {}
    }
    const assets = s.files.filter((f) => f.kind === 'asset').map((f) => f.path);
    if (assets.length) block += `\n(Reference assets stored but not viewable by agents in this build: ${assets.join(', ')})\n`;
    total += block.length; out.push(block);
  }
  return out.join('\n');
}
