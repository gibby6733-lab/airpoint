// One-off import of a JSON export of REAL Buffer posts (array of {text,publishedAt,url,views,likes,comments}).
// Appends snapshots; never overwrites history. Usage: node scripts/import-posts.js import/buffer-sent-posts.json
const fs = require('node:fs');
const { get, run } = require('../lib/db');
const { addSnapshot, ytIdFrom, titleOf } = require('../lib/sync');
const rows = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); let n = 0;
for (const r of rows) {
  const yid = ytIdFrom(r.url); let v = yid && get('SELECT id FROM videos WHERE youtube_id=?', yid);
  if (!v) { const x = run('INSERT INTO videos(title,description,status,video_url,thumbnail,youtube_id,published_at) VALUES(?,?,?,?,?,?,?)', r.title || titleOf(r.text), r.text || '', 'Published', r.url || '', r.thumbnail || '', yid, r.publishedAt.slice(0, 19).replace('T', ' ')); v = { id: Number(x.lastInsertRowid) }; }
  addSnapshot(v.id, 'buffer', { views: r.views, likes: r.likes, comments: r.comments }); n++;
}
console.log(`Imported ${n} posts`);
