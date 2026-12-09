// Data synchronisation: plain HTTP + SQL. Never calls Claude.
const { all, get, run, db, getSetting } = require('./db');
const buffer = require('./buffer');
const yt = require('./youtube');
const nowIso = () => new Date().toISOString().slice(0, 19);
const log = (source, ok, message, count = 0) => run('INSERT INTO sync_log(source,ok,message,count) VALUES(?,?,?,?)', source, ok ? 1 : 0, message, count);

// Append-only: a new row each time, skipped only if identical to the newest row of the same source from the last 6h.
function addSnapshot(videoId, source, m) {
  const last = get('SELECT * FROM snapshots WHERE video_id=? AND source=? ORDER BY taken_at DESC LIMIT 1', videoId, source);
  const f = ['views', 'likes', 'comments', 'shares', 'subs_gained', 'avg_view_duration', 'avg_view_pct'];
  if (last && Date.now() - Date.parse(last.taken_at + 'Z') < 6 * 3600000 && f.every(k => (last[k] ?? null) === (m[k] ?? null))) return false;
  run('INSERT INTO snapshots(video_id,taken_at,source,views,likes,comments,shares,subs_gained,avg_view_duration,avg_view_pct) VALUES(?,?,?,?,?,?,?,?,?,?)',
    videoId, nowIso(), source, ...f.map(k => m[k] ?? null));
  return true;
}
const ytIdFrom = s => (s && (/shorts\/([\w-]{11})/.exec(s) || /[?&]v=([\w-]{11})/.exec(s) || /youtu\.be\/([\w-]{11})/.exec(s))?.[1]) || null;
const titleOf = t => (t || '').split(/[.\n]/)[0].trim().slice(0, 90) || 'Untitled';

async function syncBuffer() {
  try {
    const posts = await buffer.fetchPosts(); let n = 0;
    for (const p of posts) {
      const asset = (p.assets || []).find(a => a.source) || {};
      const yid = ytIdFrom(asset.source);
      let v = (yid && get('SELECT * FROM videos WHERE youtube_id=?', yid)) || get('SELECT * FROM videos WHERE buffer_post_id=?', p.id);
      const sent = p.status === 'sent', when = (sent ? p.sentAt : p.dueAt || '').slice(0, 19).replace('T', ' ') || null;
      if (!v) {
        const r = run('INSERT INTO videos(title,description,status,video_url,thumbnail,youtube_id,buffer_post_id,published_at,publish_at) VALUES(?,?,?,?,?,?,?,?,?)',
          titleOf(p.text), p.text || '', sent ? 'Published' : 'Scheduled', asset.source || '', asset.thumbnail || '', yid, p.id, sent ? when : null, sent ? null : when);
        v = { id: Number(r.lastInsertRowid) };
      } else run('UPDATE videos SET buffer_post_id=?, youtube_id=COALESCE(youtube_id,?), video_url=CASE WHEN video_url="" THEN ? ELSE video_url END, thumbnail=CASE WHEN thumbnail="" THEN ? ELSE thumbnail END, status=?, published_at=COALESCE(published_at,?), publish_at=? WHERE id=?',
        p.id, yid, asset.source || '', asset.thumbnail || '', sent ? 'Published' : 'Scheduled', sent ? when : null, sent ? null : when, v.id);
      const mm = Object.fromEntries((p.metrics || []).map(x => [x.type, x.value]));
      if (sent && Object.keys(mm).length) addSnapshot(v.id, 'buffer', { views: mm.views, likes: mm.reactions, comments: mm.comments, shares: mm.shares });
      n++;
    }
    log('buffer', true, `Synced ${n} YouTube posts`, n); return { ok: true, count: n };
  } catch (e) { log('buffer', false, String(e.message)); return { ok: false, error: String(e.message) }; }
}

async function syncYouTube() {
  try {
    const ch = await yt.channelStats();
    if (!ch.hidden) run('INSERT INTO channel_snapshots(taken_at,subscribers,total_views,video_count) VALUES(?,?,?,?)', nowIso(), ch.subscribers, ch.total_views, ch.video_count);
    const vids = await yt.uploads(ch.uploads); let n = 0;
    for (const x of vids) {
      let v = get('SELECT * FROM videos WHERE youtube_id=?', x.youtube_id);
      if (!v) {
        // try to claim an existing Buffer-created entry with the same title
        v = get('SELECT * FROM videos WHERE youtube_id IS NULL AND lower(title)=lower(?)', x.title);
        if (v) run('UPDATE videos SET youtube_id=? WHERE id=?', x.youtube_id, v.id);
      }
      if (!v) { const r = run('INSERT INTO videos(title,description,status,video_url,thumbnail,youtube_id,length_sec,published_at) VALUES(?,?,?,?,?,?,?,?)', x.title, x.description, 'Published', `https://www.youtube.com/shorts/${x.youtube_id}`, x.thumbnail, x.youtube_id, x.length_sec, x.published_at.slice(0, 19).replace('T', ' ')); v = { id: Number(r.lastInsertRowid) }; }
      else run("UPDATE videos SET length_sec=COALESCE(length_sec,?), thumbnail=CASE WHEN thumbnail='' THEN ? ELSE thumbnail END, status='Published', published_at=COALESCE(published_at,?), video_url=CASE WHEN video_url='' THEN ? ELSE video_url END WHERE id=?", x.length_sec, x.thumbnail, x.published_at.slice(0, 19).replace('T', ' '), `https://www.youtube.com/shorts/${x.youtube_id}`, v.id);
      addSnapshot(v.id, 'youtube_data', { views: x.views, likes: x.likes, comments: x.comments }); n++;
    }
    let an = null, anNote = 'YouTube Analytics (retention, shares, subscribers gained) not connected — those metrics are unavailable.';
    try {
      an = await yt.analytics();
      if (an) {
        anNote = `Analytics synced for ${an.length} videos.`;
        for (const r of an) { const v = get('SELECT id FROM videos WHERE youtube_id=?', r.video); if (v) addSnapshot(v.id, 'youtube_analytics', { views: r.views, likes: r.likes, comments: r.comments, shares: r.shares, subs_gained: r.subscribersGained, avg_view_duration: r.averageViewDuration, avg_view_pct: r.averageViewPercentage }); }
      }
    } catch (e) { anNote = 'Analytics error: ' + e.message; }
    log('youtube', true, `${n} videos. ${anNote}`, n); return { ok: true, count: n, analytics: anNote };
  } catch (e) { log('youtube', false, String(e.message)); return { ok: false, error: String(e.message) }; }
}
const lastSync = () => ({ buffer: get("SELECT * FROM sync_log WHERE source='buffer' ORDER BY id DESC LIMIT 1"), youtube: get("SELECT * FROM sync_log WHERE source='youtube' ORDER BY id DESC LIMIT 1"),
  buffer_ok: get("SELECT ts FROM sync_log WHERE source='buffer' AND ok=1 ORDER BY id DESC LIMIT 1")?.ts || null, youtube_ok: get("SELECT ts FROM sync_log WHERE source='youtube' AND ok=1 ORDER BY id DESC LIMIT 1")?.ts || null });
module.exports = { syncBuffer, syncYouTube, lastSync, addSnapshot, ytIdFrom, titleOf };
