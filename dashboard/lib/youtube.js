// YouTube Data API v3 (API key: public stats, uploads list) + YouTube Analytics API v2 (OAuth refresh token: retention, shares, subs).
const { getSetting } = require('./db');
const API = 'https://www.googleapis.com/youtube/v3';
async function j(url, opts) { const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(30000) }); const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = { raw: t }; } if (!r.ok) throw new Error(`YouTube ${r.status}: ${d?.error?.message || t.slice(0, 200)}`); return d; }
const iso = d => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || ''); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : null; };

async function channelStats() {
  const key = getSetting('youtube_api_key'), id = getSetting('youtube_channel_id');
  if (!key || !id) throw new Error('YouTube API key and Channel ID required (Settings → YouTube).');
  const d = await j(`${API}/channels?part=statistics,contentDetails&id=${encodeURIComponent(id)}&key=${key}`);
  const c = d.items?.[0]; if (!c) throw new Error('Channel not found for that ID.');
  return { subscribers: +c.statistics.subscriberCount || null, hidden: !!c.statistics.hiddenSubscriberCount, total_views: +c.statistics.viewCount, video_count: +c.statistics.videoCount, uploads: c.contentDetails.relatedPlaylists.uploads };
}
async function uploads(playlist, max = 200) {
  const key = getSetting('youtube_api_key'); const ids = []; let page = '';
  while (ids.length < max) {
    const d = await j(`${API}/playlistItems?part=contentDetails&maxResults=50&playlistId=${playlist}&key=${key}${page}`);
    ids.push(...d.items.map(i => i.contentDetails.videoId)); if (!d.nextPageToken) break; page = `&pageToken=${d.nextPageToken}`;
  }
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const d = await j(`${API}/videos?part=snippet,statistics,contentDetails&id=${ids.slice(i, i + 50).join(',')}&key=${key}`);
    for (const v of d.items) out.push({ youtube_id: v.id, title: v.snippet.title, description: v.snippet.description, published_at: v.snippet.publishedAt, thumbnail: v.snippet.thumbnails?.medium?.url || '', length_sec: iso(v.contentDetails.duration), views: +v.statistics.viewCount, likes: v.statistics.likeCount != null ? +v.statistics.likeCount : null, comments: v.statistics.commentCount != null ? +v.statistics.commentCount : null });
  }
  return out;
}
async function accessToken() {
  const cid = getSetting('youtube_client_id'), sec = getSetting('youtube_client_secret'), rt = getSetting('youtube_refresh_token');
  if (!cid || !sec || !rt) return null;
  const d = await j('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: cid, client_secret: sec, refresh_token: rt, grant_type: 'refresh_token' }) });
  return d.access_token;
}
// Per-video lifetime analytics. Returns null if OAuth isn't configured (caller must label the metrics "unavailable").
async function analytics() {
  const at = await accessToken(); if (!at) return null;
  const end = new Date().toISOString().slice(0, 10);
  const q = new URLSearchParams({ ids: 'channel==MINE', startDate: '2005-02-14', endDate: end, dimensions: 'video', metrics: 'views,likes,comments,shares,subscribersGained,averageViewDuration,averageViewPercentage', sort: '-views', maxResults: '200' });
  const d = await j(`https://youtubeanalytics.googleapis.com/v2/reports?${q}`, { headers: { authorization: `Bearer ${at}` } });
  const cols = d.columnHeaders.map(c => c.name);
  return (d.rows || []).map(r => Object.fromEntries(cols.map((c, i) => [c, r[i]])));
}
module.exports = { channelStats, uploads, analytics };
