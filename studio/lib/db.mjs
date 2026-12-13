import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..');
export const DATA = process.env.STUDIO_DATA || path.join(ROOT, 'data');
fs.mkdirSync(DATA, { recursive: true });
export const db = new DatabaseSync(path.join(DATA, 'studio.db'));

db.exec(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS skills(id TEXT PRIMARY KEY, name TEXT, description TEXT, version INT, active INT DEFAULT 1, agents TEXT, parsed TEXT, created_at INT, updated_at INT);
CREATE TABLE IF NOT EXISTS skill_files(skill_id TEXT, path TEXT, size INT, kind TEXT, PRIMARY KEY(skill_id,path));
CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, name TEXT, brief TEXT, status TEXT, skill_ids TEXT, settings TEXT, created_at INT, updated_at INT, final_render_id TEXT, error TEXT);
CREATE TABLE IF NOT EXISTS agent_state(project_id TEXT, role TEXT, paused INT DEFAULT 0, stopped INT DEFAULT 0, PRIMARY KEY(project_id,role));
CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY, project_id TEXT, agent TEXT, key TEXT, title TEXT, description TEXT, status TEXT, depends_on TEXT, parent_id TEXT, created_by TEXT, result TEXT, error TEXT, progress REAL DEFAULT 0, note TEXT, attempts INT DEFAULT 0, turns INT DEFAULT 0, created_at INT, started_at INT, finished_at INT);
CREATE INDEX IF NOT EXISTS tasks_p ON tasks(project_id,status);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT, project_id TEXT, from_agent TEXT, to_agent TEXT, text TEXT, ts INT, task_id TEXT, seen INT DEFAULT 0);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT, project_id TEXT, agent TEXT, type TEXT, text TEXT, data TEXT, ts INT);
CREATE INDEX IF NOT EXISTS events_p ON events(project_id,id);
CREATE TABLE IF NOT EXISTS file_versions(project_id TEXT, path TEXT, version INT, content TEXT, agent TEXT, ts INT, note TEXT, PRIMARY KEY(project_id,path,version));
CREATE TABLE IF NOT EXISTS renders(id TEXT PRIMARY KEY, project_id TEXT, scene_id TEXT, spec_hash TEXT, kind TEXT, status TEXT, progress REAL DEFAULT 0, width INT, height INT, fps INT, frames INT, done_frames INT DEFAULT 0, output TEXT, poster TEXT, error TEXT, analysis TEXT, requested_by TEXT, created_at INT, started_at INT, finished_at INT);
CREATE TABLE IF NOT EXISTS qc_reports(id TEXT PRIMARY KEY, project_id TEXT, scene_id TEXT, render_id TEXT, spec_hash TEXT, status TEXT, issues TEXT, checks TEXT, round INT, created_at INT);
CREATE TABLE IF NOT EXISTS exports(id TEXT PRIMARY KEY, project_id TEXT, kind TEXT, path TEXT, size INT, created_at INT);
`);

// lightweight migrations for databases created by earlier versions
try { db.prepare('SELECT seen FROM messages LIMIT 1').get(); } catch { db.exec('ALTER TABLE messages ADD COLUMN seen INT DEFAULT 0'); }

export const all = (sql, ...p) => db.prepare(sql).all(...p);
export const get = (sql, ...p) => db.prepare(sql).get(...p);
export const run = (sql, ...p) => db.prepare(sql).run(...p);
export const now = () => Date.now();
export const uid = (p) => p + '_' + crypto.randomBytes(5).toString('hex');
export const J = (s, d = null) => { try { return s == null ? d : JSON.parse(s); } catch { return d; } };
export const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);

export function setting(k, def = null) { const r = get('SELECT v FROM settings WHERE k=?', k); return r ? J(r.v, def) : def; }
export function setSetting(k, v) { run('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, JSON.stringify(v)); }

export const projectDir = (pid) => { const d = path.join(DATA, 'projects', pid); fs.mkdirSync(d, { recursive: true }); return d; };
export const skillDir = (sid) => { const d = path.join(DATA, 'skills', sid); fs.mkdirSync(d, { recursive: true }); return d; };
