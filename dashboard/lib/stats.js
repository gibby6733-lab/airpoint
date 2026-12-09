// ALL analytics are plain code over stored data. No AI. No network.
const { all, get, getSetting } = require('./db');
const DAY = 86400000;
const num = x => (x == null || Number.isNaN(+x) ? null : +x);
const median = a => { a = a.filter(x => x != null).sort((x, y) => x - y); if (!a.length) return null; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const sum = a => a.reduce((s, x) => s + (x || 0), 0);
const ts = s => (s ? Date.parse(s.includes('T') || s.endsWith('Z') ? s : s.replace(' ', 'T') + 'Z') : NaN);
const tz = () => getSetting('timezone', 'America/New_York');

function latestSnap(videoId, before) {
  return before
    ? get('SELECT * FROM snapshots WHERE video_id=? AND taken_at<=? ORDER BY taken_at DESC LIMIT 1', videoId, before)
    : get('SELECT * FROM snapshots WHERE video_id=? ORDER BY taken_at DESC LIMIT 1', videoId);
}
// Best snapshot per source preference: youtube_analytics > youtube_data > buffer > manual (latest of each, newest wins by time)
function latestMetrics(videoId) {
  const rows = all('SELECT * FROM snapshots WHERE video_id=? ORDER BY taken_at DESC', videoId);
  if (!rows.length) return null;
  const m = { ...rows[0] }; // newest snapshot
  // fill fields missing in newest from newer-than-nothing others (e.g. retention only from analytics) — never invent
  for (const k of ['views', 'likes', 'comments', 'shares', 'subs_gained', 'avg_view_duration', 'avg_view_pct'])
    if (m[k] == null) { const r = rows.find(x => x[k] != null); if (r) m[k] = r[k]; }
  return m;
}
function ageDays(v, now = Date.now()) { const p = ts(v.published_at); return Number.isNaN(p) ? null : Math.max(0, (now - p) / DAY); }
const engagement = m => (m && m.views > 0 && m.likes != null ? (m.likes + (m.comments || 0) + (m.shares || 0)) / m.views : null);

// Milestones: closest snapshot taken at-or-after N hours of age, within tolerance. Labelled with the real age used.
const MILESTONES = [['24h', 24], ['48h', 48], ['7d', 168], ['30d', 720]];
function milestones(v) {
  const p = ts(v.published_at); if (Number.isNaN(p)) return {};
  const snaps = all('SELECT * FROM snapshots WHERE video_id=? AND views IS NOT NULL ORDER BY taken_at', v.id);
  const out = {};
  for (const [label, h] of MILESTONES) {
    const target = p + h * 3600000, tol = Math.max(h * 0.25, 12) * 3600000;
    let best = null;
    for (const s of snaps) { const d = ts(s.taken_at) - target; if (d >= 0 && d <= tol && (!best || d < best.d)) best = { s, d }; }
    out[label] = best ? { views: best.s.views, likes: best.s.likes, actual_age_h: Math.round((ts(best.s.taken_at) - p) / 3600000) } : null;
  }
  return out;
}

function published() {
  return all("SELECT * FROM videos WHERE published_at IS NOT NULL").map(v => {
    const m = latestMetrics(v.id);
    return { ...v, m, age: ageDays(v), eng: engagement(m), vpd: m && m.views != null && ageDays(v) != null ? m.views / Math.max(ageDays(v), 1) : null };
  });
}
function windowStart(range, custom) {
  const now = Date.now();
  if (range === 'custom' && custom?.from) return { from: Date.parse(custom.from), to: custom.to ? Date.parse(custom.to) + DAY : now };
  const d = { '24h': 1, '7d': 7, '30d': 30, '90d': 90 }[range];
  return d ? { from: now - d * DAY, to: now } : { from: 0, to: now };
}

function overview(range, custom) {
  const w = windowStart(range, custom);
  const pubAll = published();
  const pub = pubAll.filter(v => { const p = ts(v.published_at); return p >= w.from && p <= w.to; });
  const scheduled = all("SELECT id FROM videos WHERE status='Scheduled'").length;
  const views = sum(pub.map(v => v.m?.views)), likes = sum(pub.map(v => v.m?.likes)), comments = sum(pub.map(v => v.m?.comments));
  const withViews = pub.filter(v => v.m?.views != null);
  const rank = [...withViews].sort((a, b) => b.m.views - a.m.views);
  const ch = all('SELECT * FROM channel_snapshots ORDER BY taken_at');
  const inWin = ch.filter(c => ts(c.taken_at) >= w.from);
  let subDelta = null;
  if (inWin.length >= 2) subDelta = inWin[inWin.length - 1].subscribers - inWin[0].subscribers;
  const mini = v => v && { id: v.id, title: v.title, views: v.m.views, likes: v.m.likes, url: v.video_url };
  return {
    published: pub.length, scheduled, views, likes, comments,
    shares: sum(pub.map(v => v.m?.shares)) || null,
    avg_views: withViews.length ? Math.round(views / withViews.length) : null,
    best: mini(rank[0]), worst: mini(rank[rank.length - 1]),
    engagement_rate: views > 0 ? (likes + comments) / views : null,
    subscribers_now: ch.length ? ch[ch.length - 1].subscribers : null,
    subscriber_change: subDelta,
    subscriber_note: ch.length < 2 ? 'Needs at least 2 syncs with channel stats to show growth.' : null,
    videos_without_metrics: pub.length - withViews.length,
  };
}

// Views gained inside a window, from snapshot deltas (age-fair). Null if data can't support it.
function gainedInWindow(v, hours) {
  const now = Date.now(), start = new Date(now - hours * 3600000).toISOString().slice(0, 19);
  const last = latestSnap(v.id); if (!last || last.views == null) return null;
  if (ts(v.published_at) >= now - hours * 3600000) return last.views; // published inside window → all views are in-window
  const base = latestSnap(v.id, start);
  if (!base || base.views == null) return null;
  return last.views - base.views;
}
const METRICS = {
  views: v => v.m?.views, likes: v => v.m?.likes, comments: v => v.m?.comments, shares: v => v.m?.shares,
  engagement: v => v.eng, sub_conversion: v => (v.m?.subs_gained != null && v.m?.views > 0 ? v.m.subs_gained / v.m.views : null),
  avg_view_duration: v => v.m?.avg_view_duration, retention: v => v.m?.avg_view_pct, views_per_day: v => v.vpd,
};
function rankings(metric = 'views', window = 'all') {
  const pub = published();
  const hours = { '24h': 24, '7d': 168, '30d': 720, '90d': 2160 }[window];
  let rows;
  if (metric === 'fastest_growing') {
    const h = hours || 168;
    rows = pub.map(v => ({ v, val: gainedInWindow(v, h) }));
    var note = `Views gained in the last ${h}h, from stored snapshots (needs a snapshot from before the window).`;
  } else if (hours && ['views', 'likes', 'comments'].includes(metric)) {
    rows = pub.map(v => {
      const last = latestSnap(v.id); const base = latestSnap(v.id, new Date(Date.now() - hours * 3600000).toISOString().slice(0, 19));
      if (!last || last[metric] == null) return { v, val: null };
      if (ts(v.published_at) >= Date.now() - hours * 3600000) return { v, val: last[metric] };
      return { v, val: base && base[metric] != null ? last[metric] - base[metric] : null };
    });
    note = `${metric} gained within the window (snapshot difference). Videos without an earlier snapshot show "n/a".`;
  } else {
    const f = METRICS[metric] || METRICS.views;
    const from = windowStart(hours ? window : 'all').from;
    rows = pub.filter(v => ts(v.published_at) >= from).map(v => ({ v, val: num(f(v)) }));
    note = hours ? 'Videos published inside the window, by lifetime value.' : null;
  }
  rows.sort((a, b) => (b.val ?? -Infinity) - (a.val ?? -Infinity));
  return {
    note, rows: rows.map((r, i) => ({
      rank: r.val == null ? null : i + 1, id: r.v.id, title: r.v.title, url: r.v.video_url, thumbnail: r.v.thumbnail,
      published_at: r.v.published_at, value: r.val, available: r.val != null,
      views: r.v.m?.views ?? null, age_days: r.v.age != null ? +r.v.age.toFixed(1) : null,
    })),
  };
}

// ---------- Patterns ----------
const lenBucket = s => (s == null ? null : s <= 20 ? '≤20s' : s <= 30 ? '21–30s' : s <= 45 ? '31–45s' : s <= 60 ? '46–60s' : '>60s');
function hookType(v) {
  const t = (v.hook || v.title || '').trim(); if (!t) return null;
  if (/\?/.test(t)) return 'question'; if (/\d/.test(t)) return 'contains a number';
  if (/^(never|don't|stop|why|how|what|the (one|only|real))/i.test(t)) return 'command / "why-how" opener';
  if (/\b(secret|truth|nobody|no one|hidden)\b/i.test(t)) return 'mystery / secret';
  return 'statement';
}
function local(v) {
  const d = new Date(v.published_at.includes('T') ? v.published_at : v.published_at.replace(' ', 'T') + 'Z');
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz(), weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(d);
  return { day: f.find(p => p.type === 'weekday').value, hour: +f.find(p => p.type === 'hour').value % 24 };
}
const DIMS = {
  category: v => v.category || null, animation_style: v => v.animation_style || null, story_format: v => v.story_format || null,
  length: v => lenBucket(v.length_sec), hook_type: hookType, publishing_day: v => local(v).day,
  publishing_hour: v => { const h = local(v).hour; return `${String(h).padStart(2, '0')}:00`; },
};
// Performance used for pattern comparison: views per day of age, only for videos ≥3 days old (age-fair).
function patterns() {
  const MIN_AGE = 3;
  const pool = published().filter(v => v.vpd != null && v.age >= MIN_AGE);
  const overall = median(pool.map(v => v.vpd));
  const out = { basis: `Views per day since publishing, videos ≥ ${MIN_AGE} days old only (${pool.length} qualify). Lift = group median ÷ channel median.`, channel_median_vpd: overall, dims: {}, caution: 'Correlation, not causation. Groups with fewer than 3 videos are marked insufficient; a group dominated by one video is marked as such.' };
  if (!pool.length) return out;
  for (const [name, fn] of Object.entries(DIMS)) {
    const groups = {};
    for (const v of pool) { const k = fn(v); if (k) (groups[k] ||= []).push(v); }
    out.dims[name] = Object.entries(groups).map(([k, vs]) => {
      const totalViews = sum(vs.map(v => v.m.views)), top = Math.max(...vs.map(v => v.m.views || 0));
      const med = median(vs.map(v => v.vpd));
      return {
        group: k, n: vs.length, median_vpd: med, lift: overall ? med / overall : null,
        median_engagement: median(vs.map(v => v.eng)), median_retention: median(vs.map(v => v.m.avg_view_pct)),
        reliability: vs.length < 3 ? 'insufficient (n<3)' : totalViews > 0 && top / totalViews > 0.5 ? 'driven by one video' : 'repeatable',
      };
    }).sort((a, b) => (b.median_vpd ?? 0) - (a.median_vpd ?? 0));
    if (!out.dims[name].length) delete out.dims[name];
  }
  return out;
}

function alerts() {
  const pub = published().filter(v => v.m?.views != null && v.age != null);
  const out = []; if (pub.length < 4) return { alerts: [], note: 'Need at least 4 published videos with metrics to compare against the channel average.' };
  const old = pub.filter(v => v.age >= 3);
  const medV = median(old.map(v => v.vpd)), medE = median(pub.map(v => v.eng)), medR = median(pub.map(v => v.m.avg_view_pct));
  const add = (v, type, text) => out.push({ id: v.id, title: v.title, type, text });
  for (const v of old) {
    if (medV && v.vpd >= 2 * medV) add(v, 'above', `${(v.vpd / medV).toFixed(1)}× the channel median views/day (${v.vpd.toFixed(0)} vs ${medV.toFixed(0)}).`);
    if (medV && v.vpd <= 0.5 * medV && v.age >= 7) add(v, 'below', `${(v.vpd / medV).toFixed(1)}× the channel median views/day after ${Math.round(v.age)} days.`);
    if (medR != null && v.m.avg_view_pct != null && v.m.avg_view_pct >= 1.2 * medR && v.vpd < 0.8 * medV) add(v, 'retention_low_reach', `Retention ${v.m.avg_view_pct.toFixed(0)}% vs median ${medR.toFixed(0)}%, but reach is below median.`);
  }
  for (const v of pub) {
    if (medE && v.eng != null && v.m.views >= 100 && v.eng >= 1.5 * medE) add(v, 'engagement', `Engagement ${(v.eng * 100).toFixed(1)}% vs channel median ${(medE * 100).toFixed(1)}%.`);
    const g24 = gainedInWindow(v, 24), g168 = gainedInWindow(v, 168);
    if (g24 != null && g168 != null && v.age >= 2 && g168 > 0 && g24 >= 0.5 * g168 && g24 >= 50) add(v, 'fast_growth', `+${g24} views in 24h, ${Math.round((g24 / g168) * 100)}% of the last 7 days' growth.`);
  }
  return { alerts: out, note: 'Computed with plain code from stored snapshots. Medians use videos ≥3 days old.' };
}

function charts(range, custom) {
  const w = windowStart(range, custom);
  const pub = published();
  const byDate = {};
  for (const v of pub) { const p = ts(v.published_at); if (p < w.from || p > w.to) continue; const k = v.published_at.slice(0, 10); (byDate[k] ||= []).push(v); }
  const timeline = Object.keys(byDate).sort().map(d => ({ date: d, views: sum(byDate[d].map(v => v.m?.views)), likes: sum(byDate[d].map(v => v.m?.likes)), eng: (() => { const vs = sum(byDate[d].map(v => v.m?.views)); return vs ? sum(byDate[d].map(v => (v.m?.likes || 0) + (v.m?.comments || 0))) / vs : null; })(), n: byDate[d].length }));
  const dayAgg = (fn, order) => { const g = {}; for (const v of pub.filter(v => v.vpd != null && v.age >= 3)) { const k = fn(v); if (k) (g[k] ||= []).push(v.m.views); } return (order || Object.keys(g)).filter(k => g[k]).map(k => ({ label: k, avg_views: Math.round(sum(g[k]) / g[k].length), n: g[k].length })); };
  const avgBy = fn => dayAgg(fn);
  const sub = all('SELECT taken_at, subscribers FROM channel_snapshots ORDER BY taken_at').filter(c => ts(c.taken_at) >= w.from);
  const lenOrder = ['≤20s', '21–30s', '31–45s', '46–60s', '>60s'];
  return {
    timeline, subscribers: sub,
    by_day: dayAgg(v => local(v).day, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    by_hour: avgBy(v => `${String(local(v).hour).padStart(2, '0')}:00`).sort((a, b) => a.label.localeCompare(b.label)),
    by_category: avgBy(v => v.category || null), by_length: dayAgg(v => lenBucket(v.length_sec), lenOrder),
    note: 'By-day/hour/category/length use videos ≥3 days old; counts shown as n so thin groups are visible.',
  };
}

function compare(ids) {
  return ids.map(id => {
    const v = get('SELECT * FROM videos WHERE id=?', id); if (!v) return null;
    const m = latestMetrics(id), eng = engagement(m);
    const growth = all('SELECT taken_at, views, likes FROM snapshots WHERE video_id=? AND views IS NOT NULL ORDER BY taken_at', id);
    return { id, title: v.title, published_at: v.published_at, length_sec: v.length_sec, views: m?.views ?? null, likes: m?.likes ?? null, comments: m?.comments ?? null, shares: m?.shares ?? null, engagement: eng, avg_view_duration: m?.avg_view_duration ?? null, retention: m?.avg_view_pct ?? null, subs_gained: m?.subs_gained ?? null, milestones: milestones(v), growth };
  }).filter(Boolean);
}

function winners() {
  const pub = published().filter(v => v.vpd != null);
  if (pub.length < 4) return { winners: [], note: 'Need ≥4 videos with metrics to classify winners.' };
  const med = median(pub.filter(v => v.age >= 3).map(v => v.vpd)) || median(pub.map(v => v.vpd));
  const medE = median(pub.map(v => v.eng));
  const res = [];
  for (const v of pub) {
    const why = [];
    if (v.age >= 3 && v.vpd >= 2 * med) why.push(`${(v.vpd / med).toFixed(1)}× median views/day`);
    if (v.eng != null && medE && v.eng >= 1.5 * medE && v.m.views >= 100) why.push(`engagement ${(v.eng * 100).toFixed(1)}% (median ${(medE * 100).toFixed(1)}%)`);
    if (!why.length) continue;
    const similar = pub.filter(o => o.id !== v.id && ((v.category && o.category === v.category) || (v.hook && hookType(o) === hookType(v) && v.hook) || (v.length_sec && lenBucket(o.length_sec) === lenBucket(v.length_sec) && v.category === o.category))).slice(0, 4).map(o => ({ id: o.id, title: o.title }));
    res.push({ id: v.id, title: v.title, thumbnail: v.thumbnail, url: v.video_url, script: v.script, hook: v.hook || null, length_sec: v.length_sec, published_at: v.published_at, views: v.m.views, likes: v.m.likes, comments: v.m.comments, engagement: v.eng, favorite: !!v.favorite, notes: v.notes, why, similar });
  }
  res.sort((a, b) => b.views - a.views);
  return { winners: res, note: 'Winner = well above channel median views/day (age-adjusted) or unusually high engagement. One viral video is not a proven trend; see Patterns for repeatability.' };
}

function strategy() {
  const p = patterns();
  const ideas = { works: [], improving: [], test: [], weak: [], variations: [] };
  for (const [dim, groups] of Object.entries(p.dims || {})) for (const g of groups) {
    const tag = `${dim.replace('_', ' ')}: ${g.group}`;
    if (g.reliability === 'repeatable' && g.lift >= 1.3) ideas.works.push({ label: tag, n: g.n, lift: +g.lift.toFixed(2) });
    if (g.reliability === 'repeatable' && g.lift <= 0.7) ideas.weak.push({ label: tag, n: g.n, lift: +g.lift.toFixed(2) });
    if (g.reliability !== 'repeatable' && g.lift >= 1.5) ideas.test.push({ label: tag, n: g.n, lift: +g.lift.toFixed(2), why: g.reliability });
  }
  // improving categories: compare median vpd of newer half vs older half within the category
  const pub = published().filter(v => v.vpd != null && v.age >= 3 && v.category);
  const cats = {}; for (const v of pub) (cats[v.category] ||= []).push(v);
  for (const [c, vs] of Object.entries(cats)) {
    if (vs.length < 4) continue; vs.sort((a, b) => ts(a.published_at) - ts(b.published_at));
    const h = vs.length >> 1, a = median(vs.slice(0, h).map(v => v.vpd)), b = median(vs.slice(h).map(v => v.vpd));
    if (a && b / a >= 1.3) ideas.improving.push({ label: c, n: vs.length, change: +(b / a).toFixed(2) });
  }
  ideas.variations = winners().winners.slice(0, 5).map(w => ({ base: w.title, idea: `Make a variation of "${w.title}" — same ${w.hook ? 'hook structure' : 'format'}, new subject.` }));
  return { ideas, note: 'Rule-based suggestions from your own history; small samples are flagged in "test". Press the Claude button for narrative strategy.' };
}
module.exports = { overview, rankings, patterns, alerts, charts, compare, winners, strategy, milestones, published, median, engagement, latestMetrics };
