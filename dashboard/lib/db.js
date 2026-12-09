const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const { DATA, encrypt, decrypt } = require('./crypto');

const db = new DatabaseSync(process.env.DASH_DB || path.join(DATA, 'dashboard.sqlite'));
db.exec(`
PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE, salt TEXT, hash TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER, expires INTEGER);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT, secret INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS videos(
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, description TEXT DEFAULT '', script TEXT DEFAULT '',
  hashtags TEXT DEFAULT '', category TEXT DEFAULT '', hook TEXT DEFAULT '', animation_style TEXT DEFAULT '',
  story_format TEXT DEFAULT '', length_sec REAL, status TEXT DEFAULT 'Idea', source_link TEXT DEFAULT '',
  thumbnail TEXT DEFAULT '', video_url TEXT DEFAULT '', youtube_id TEXT UNIQUE, buffer_post_id TEXT,
  platform TEXT DEFAULT 'YouTube', created_at TEXT DEFAULT (datetime('now')), publish_at TEXT, published_at TEXT,
  favorite INTEGER DEFAULT 0, notes TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS snapshots(
  id INTEGER PRIMARY KEY, video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  taken_at TEXT NOT NULL, source TEXT NOT NULL, views INTEGER, likes INTEGER, comments INTEGER, shares INTEGER,
  subs_gained INTEGER, avg_view_duration REAL, avg_view_pct REAL);
CREATE INDEX IF NOT EXISTS snap_v ON snapshots(video_id, taken_at);
CREATE TABLE IF NOT EXISTS channel_snapshots(id INTEGER PRIMARY KEY, taken_at TEXT, subscribers INTEGER, total_views INTEGER, video_count INTEGER);
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY, kind TEXT, title TEXT, body TEXT, model TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS scripts(id INTEGER PRIMARY KEY, video_id INTEGER, concept TEXT, body TEXT, approved INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS claude_usage(id INTEGER PRIMARY KEY, ts TEXT DEFAULT (datetime('now')), trigger_button TEXT, model TEXT, input_tokens INTEGER, output_tokens INTEGER, est_cost REAL, ok INTEGER, error TEXT);
CREATE TABLE IF NOT EXISTS sync_log(id INTEGER PRIMARY KEY, ts TEXT DEFAULT (datetime('now')), source TEXT, ok INTEGER, message TEXT, count INTEGER);
CREATE TABLE IF NOT EXISTS publish_log(id INTEGER PRIMARY KEY, ts TEXT DEFAULT (datetime('now')), video_id INTEGER, platform TEXT, ok INTEGER, message TEXT, buffer_post_id TEXT);
`);

const all = (sql, ...p) => db.prepare(sql).all(...p);
const get = (sql, ...p) => db.prepare(sql).get(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);

const SECRET_KEYS = new Set(['buffer_token', 'youtube_api_key', 'youtube_client_secret', 'youtube_refresh_token', 'claude_api_key']);
function setSetting(k, v) {
  const secret = SECRET_KEYS.has(k) ? 1 : 0;
  run('INSERT INTO settings(key,value,secret) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, secret=excluded.secret',
    k, secret ? encrypt(v) : String(v), secret);
}
function getSetting(k, dflt = '') {
  const r = get('SELECT value, secret FROM settings WHERE key=?', k);
  if (!r) return dflt;
  try { return r.secret ? decrypt(r.value) : r.value; } catch { return dflt; }
}
function publicSettings() { // never returns secrets, only whether they're set
  const out = {};
  for (const r of all('SELECT key, secret FROM settings')) out[r.key] = r.secret ? '••• set' : getSetting(r.key);
  return out;
}
module.exports = { db, all, get, run, setSetting, getSetting, publicSettings, SECRET_KEYS };
