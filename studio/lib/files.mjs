// Versioned project file store. Every write creates a new immutable version (originals are never overwritten).
import { all, get, run, now } from './db.mjs';
import { emit, changed } from './events.mjs';

export function normPath(p) {
  if (typeof p !== 'string') throw new Error('path must be a string');
  p = p.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!p || p.length > 120 || p.split('/').some((s) => s === '..' || s === '' || s === '.')) throw new Error('invalid path: ' + p);
  if (!/^[\w\-./ ]+$/.test(p)) throw new Error('path contains unsupported characters: ' + p);
  return p;
}
export function latest(pid, path) { return get('SELECT * FROM file_versions WHERE project_id=? AND path=? ORDER BY version DESC LIMIT 1', pid, path); }
export function readFile(pid, path, version) {
  const r = version ? get('SELECT * FROM file_versions WHERE project_id=? AND path=? AND version=?', pid, path, version) : latest(pid, path);
  return r || null;
}
export function listFiles(pid, prefix = '') {
  return all(`SELECT f.path, f.version, f.agent, f.ts, f.note, length(f.content) AS size,
     (SELECT count(*) FROM file_versions v WHERE v.project_id=f.project_id AND v.path=f.path) AS versions
     FROM file_versions f WHERE f.project_id=? AND f.version=(SELECT max(version) FROM file_versions v WHERE v.project_id=f.project_id AND v.path=f.path) AND f.path LIKE ? ORDER BY f.path`, pid, prefix + '%');
}
export function history(pid, path) { return all('SELECT path,version,agent,ts,note,length(content) AS size FROM file_versions WHERE project_id=? AND path=? ORDER BY version DESC', pid, path); }

export function validateShape(path, obj) {
  const errs = [];
  if (/^scenes\/[^/]+\.json$/.test(path)) {
    const stem = path.split('/').pop().replace(/\.json$/, '');
    if (obj.id !== stem) errs.push(`scene "id" must equal the file name "${stem}"`);
    if (typeof obj.duration !== 'number' || !(obj.duration > 0)) errs.push('scene needs numeric "duration" > 0');
  }
  if (/^characters\/[^/]+\.json$/.test(path)) {
    const stem = path.split('/').pop().replace(/\.json$/, '');
    if (obj.id !== stem) errs.push(`character "id" must equal the file name "${stem}"`);
  }
  if (/^environments\/[^/]+\.json$/.test(path)) {
    const stem = path.split('/').pop().replace(/\.json$/, '');
    if (obj.id !== stem) errs.push(`environment "id" must equal the file name "${stem}"`);
  }
  return errs;
}

export function writeFile(pid, path, content, agent = 'user', note = '') {
  path = normPath(path);
  if (content && typeof content === 'object') content = JSON.stringify(content, null, 2);
  if (typeof content !== 'string') throw new Error('content must be a string or (for .json files) an object');
  if (content.length > 400000) throw new Error('file too large (>400 KB)');
  if (path.endsWith('.json')) {
    let obj; try { obj = JSON.parse(content); } catch (e) { throw new Error('invalid JSON in ' + path + ': ' + e.message); }
    const errs = validateShape(path, obj);
    if (errs.length) throw new Error('schema errors in ' + path + ': ' + errs.join('; '));
    content = JSON.stringify(obj, null, 2);
  }
  const cur = latest(pid, path);
  if (cur && cur.content === content) return { path, version: cur.version, unchanged: true };
  const version = (cur ? cur.version : 0) + 1;
  run('INSERT INTO file_versions(project_id,path,version,content,agent,ts,note) VALUES(?,?,?,?,?,?,?)', pid, path, version, content, agent, now(), note || '');
  emit(pid, agent, 'file', `${cur ? 'modified' : 'created'} ${path} (v${version})`, { path, version });
  changed('files', pid);
  return { path, version };
}
export function restore(pid, path, version, agent = 'user') {
  const old = readFile(pid, path, version); if (!old) throw new Error('version not found');
  return writeFile(pid, path, old.content, agent, `restored from v${version}`);
}
