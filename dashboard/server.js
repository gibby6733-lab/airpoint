const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { db, all, get, run, setSetting, getSetting, publicSettings, SECRET_KEYS } = require('./lib/db');
const { hashPassword, verifyPassword } = require('./lib/crypto');
const stats = require('./lib/stats');
const sync = require('./lib/sync');
const buffer = require('./lib/buffer');
const { callClaude } = require('./lib/claude');
const studio = require('./lib/studio');

const PORT = +process.env.PORT || 3000, HOST = process.env.HOST || '127.0.0.1';
const PUB = path.join(__dirname, 'public');
const STATUSES = ['Idea', 'Script Needed', 'In Production', 'Editing', 'Ready to Publish', 'Scheduled', 'Published', 'Analyzing'];
const VIDEO_FIELDS = ['title', 'description', 'script', 'hashtags', 'category', 'hook', 'animation_style', 'story_format', 'length_sec', 'status', 'source_link', 'thumbnail', 'video_url', 'youtube_id', 'platform', 'publish_at', 'published_at', 'favorite', 'notes'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

const send = (res, code, body, headers = {}) => { const s = typeof body === 'string' ? body : JSON.stringify(body); res.writeHead(code, { 'content-type': typeof body === 'string' ? 'text/plain' : 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers }); res.end(s); };
const readBody = req => new Promise((ok, no) => { let d = ''; req.on('data', c => { d += c; if (d.length > 2e6) { no(new Error('too large')); req.destroy(); } }); req.on('end', () => { try { ok(d ? JSON.parse(d) : {}); } catch { no(new Error('bad json')); } }); });
const cookie = req => Object.fromEntries((req.headers.cookie || '').split(/;\s*/).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
const session = req => { const t = cookie(req).sid; if (!t) return null; const s = get('SELECT * FROM sessions WHERE token=? AND expires>?', t, Date.now()); return s || null; };
const attempts = new Map();

// ---- the three Claude-powered actions: each needs a manual click confirmation ----
const CLAUDE_BUTTONS = { 'generate-script': 1, 'analyze-performance': 1, 'analyze-winners': 1, 'generate-strategy': 1, 'polish-post': 1, 'analyze-quality': 1 };
const compactVideos = () => stats.published().filter(v => v.m?.views != null).map(v => ({ title: v.title, published: v.published_at?.slice(0, 16), len_s: v.length_sec, views: v.m.views, likes: v.m.likes, comments: v.m.comments, shares: v.m.shares, eng_pct: v.eng != null ? +(v.eng * 100).toFixed(2) : null, retention_pct: v.m.avg_view_pct, avg_view_s: v.m.avg_view_duration, age_days: v.age != null ? +v.age.toFixed(1) : null, views_per_day: v.vpd != null ? +v.vpd.toFixed(1) : null, category: v.category || null, hook: v.hook || null, style: v.animation_style || null, format: v.story_format || null }));
const SYS = 'You are a YouTube Shorts analyst for an animation channel. Use ONLY the supplied data. Never invent metrics. Mention sample sizes, distinguish correlation from causation, and do not treat one viral video as a trend. Where a metric is null, say it is unavailable. Be concise and organized with headings.';
async function claudeAction(button, body) {
  if (button === 'generate-script') {
    const r = await callClaude(button, 'You are a scriptwriter for 30-second animated YouTube Shorts (vertical, voiceover-driven). Output sections: Suggested Title, Opening Hook (first 2 seconds), Scene-by-scene breakdown (time range, narration/dialogue, visual direction, sound effects), Ending, Description, Hashtags. Keep it tight enough for ~30 seconds spoken.', `Concept: ${body.concept}\n${body.notes ? 'Notes: ' + body.notes + '\n' : ''}${body.existing ? 'Improve this existing script instead of starting over:\n' + body.existing : ''}`, { maxTokens: 2000 });
    const id = run('INSERT INTO scripts(video_id,concept,body) VALUES(?,?,?)', body.video_id || null, body.concept, r.text).lastInsertRowid;
    return { script_id: Number(id), text: r.text, usage: r };
  }
  if (button === 'polish-post') {
    const r = await callClaude(button, 'Improve this Shorts post title/description/hashtags for click-through without clickbait lies. Return Title, Description, Hashtags.', `Title: ${body.title}\nDescription: ${body.description}\nHashtags: ${body.hashtags}`, { maxTokens: 600 });
    return { text: r.text, usage: r };
  }
  if (button === 'analyze-quality') {
    const v = get('SELECT * FROM versions WHERE id=?', body.version_id); if (!v) throw new Error('version not found');
    const frames = await studio.extractFrames(v.id, Math.min(+body.frames || 6, 8));
    const content = [{ type: 'text', text: `Technical metadata (measured by ffprobe/ffmpeg):\n${v.tech}\n\nProduction notes: ${v.notes || '(none)'}\nChanges in this version: ${v.changes || '(none)'}\n\nBelow are ${frames.length} frames sampled evenly across the video (timestamps in seconds). You cannot see motion or hear audio — judge motion/audio/pacing ONLY from metadata and say plainly what you cannot assess from stills.\nIdentify: 1) animation problems 2) unfinished scenes 3) poor rendering 4) visual inconsistencies 5) unnatural character movement (only if evident) 6) weak camera movement (only if evident) 7) audio problems (from loudness/peak data only) 8) pacing issues 9) opportunities to improve visual quality 10) specific, actionable instructions for the next version. Reference frame timestamps.` }];
    frames.forEach(f => { content.push({ type: 'text', text: `Frame at ${f.at}s:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: f.b64 } }); });
    const r = await callClaude(button, 'You are a rigorous QA reviewer for 9:16 animated YouTube Shorts. Be specific and actionable. Never claim to have seen motion or heard audio.', content, { maxTokens: 2200 });
    const rid = run('INSERT INTO reports(kind,title,body,model) VALUES(?,?,?,?)', 'quality', `Quality review — ${v.label} — ${new Date().toISOString().slice(0, 10)}`, r.text, r.model).lastInsertRowid;
    run('UPDATE versions SET quality_notes=? WHERE id=?', r.text, v.id);
    return { report_id: Number(rid), text: r.text, usage: r };
  }
  const data = JSON.stringify(compactVideos());
  if (!JSON.parse(data).length) throw Object.assign(new Error('No videos with stored metrics yet — sync or import first. (No Claude call was made.)'), { code: 'NO_DATA' });
  let user, kind, title;
  if (button === 'analyze-performance') {
    kind = 'performance'; title = 'Performance analysis';
    user = `Stored analytics for my published Shorts (JSON):\n${data}\n\nProduce: 1) What is working 2) What is not working 3) Why certain videos performed better 4) Patterns in titles and hooks 5) Recommendations for future Shorts 6) Recommended topics 7) Recommended lengths 8) Recommended posting times 9) Specific improvements for next uploads. Flag small samples.`;
  } else if (button === 'analyze-winners') {
    kind = 'winners'; title = 'Winning videos analysis';
    const w = stats.winners().winners.slice(0, 12).map(x => ({ title: x.title, hook: x.hook, len: x.length_sec, views: x.views, eng: x.engagement, why: x.why, script: (x.script || '').slice(0, 600) }));
    user = `Top-performing videos (rule-based winners, JSON):\n${JSON.stringify(w)}\n\nAll videos for context:\n${data}\n\nExplain: 1) what winners have in common 2) which hooks work 3) topics deserving more videos 4) best lengths 5) storytelling techniques 6) animation styles 7) publishing patterns 8) what to create next 9) what to stop doing 10) five specific new video concepts. Flag small samples and non-causal correlations.`;
  } else {
    kind = 'strategy'; title = 'Content strategy';
    user = `Rule-based strategy signals (JSON):\n${JSON.stringify(stats.strategy())}\n\nPatterns:\n${JSON.stringify(stats.patterns())}\n\nVideos:\n${data}\n\nWrite a content strategy: what to make next, formats to test, formats to drop, variations of winners, a 7-video plan.`;
  }
  const r = await callClaude(button, SYS, user, { maxTokens: 3000 });
  const rid = run('INSERT INTO reports(kind,title,body,model) VALUES(?,?,?,?)', kind, `${title} — ${new Date().toISOString().slice(0, 10)}`, r.text, r.model).lastInsertRowid;
  return { report_id: Number(rid), text: r.text, usage: r };
}

// ---- routes ----
async function api(req, res, url) {
  const m = req.method, p = url.pathname, q = url.searchParams;
  if (m !== 'GET' && req.headers['x-requested-with'] !== 'dashboard') return send(res, 403, { error: 'missing X-Requested-With' });
  if (p === '/api/state' && m === 'GET') return send(res, 200, { users: get('SELECT COUNT(*) c FROM users').c, authed: !!session(req) });
  if (p === '/api/setup' && m === 'POST') {
    if (get('SELECT COUNT(*) c FROM users').c) return send(res, 403, { error: 'already set up' });
    const b = await readBody(req); if (!b.username || (b.password || '').length < 10) return send(res, 400, { error: 'username and a password of 10+ characters required' });
    const h = hashPassword(b.password); run('INSERT INTO users(username,salt,hash) VALUES(?,?,?)', b.username, h.salt, h.hash); return login(res, 1);
  }
  if (p === '/api/login' && m === 'POST') {
    const ip = req.socket.remoteAddress, a = attempts.get(ip) || { n: 0, t: Date.now() };
    if (a.n >= 8 && Date.now() - a.t < 600000) return send(res, 429, { error: 'too many attempts, wait 10 minutes' });
    const b = await readBody(req), u = get('SELECT * FROM users WHERE username=?', b.username || '');
    if (!u || !verifyPassword(b.password || '', u.salt, u.hash)) { attempts.set(ip, { n: a.n + 1, t: a.t }); return send(res, 401, { error: 'wrong username or password' }); }
    attempts.delete(ip); return login(res, u.id);
  }
  if (!session(req)) return send(res, 401, { error: 'login required' });
  if (p === '/api/logout') { run('DELETE FROM sessions WHERE token=?', cookie(req).sid); return send(res, 200, { ok: true }, { 'set-cookie': 'sid=; Max-Age=0; Path=/' }); }

  if (p === '/api/overview') return send(res, 200, { ...stats.overview(q.get('range') || '30d', { from: q.get('from'), to: q.get('to') }), sync: sync.lastSync(), alerts: stats.alerts().alerts.slice(0, 8) });
  if (p === '/api/charts') return send(res, 200, stats.charts(q.get('range') || '90d', { from: q.get('from'), to: q.get('to') }));
  if (p === '/api/rankings') return send(res, 200, stats.rankings(q.get('metric') || 'views', q.get('window') || 'all'));
  if (p === '/api/patterns') return send(res, 200, stats.patterns());
  if (p === '/api/alerts') return send(res, 200, stats.alerts());
  if (p === '/api/winners') return send(res, 200, stats.winners());
  if (p === '/api/strategy') return send(res, 200, stats.strategy());
  if (p === '/api/compare') return send(res, 200, stats.compare((q.get('ids') || '').split(',').map(Number).filter(Boolean)));

  if (p === '/api/videos' && m === 'GET') {
    const rows = all('SELECT * FROM videos ORDER BY COALESCE(published_at, publish_at, created_at) DESC');
    return send(res, 200, rows.map(v => ({ ...v, metrics: stats.latestMetrics(v.id), milestones: v.published_at ? stats.milestones(v) : {} })));
  }
  if (p === '/api/videos' && m === 'POST') {
    const b = await readBody(req); if (!b.title) return send(res, 400, { error: 'title required' });
    if (b.status && !STATUSES.includes(b.status)) return send(res, 400, { error: 'bad status' });
    const f = VIDEO_FIELDS.filter(k => b[k] !== undefined);
    const r = run(`INSERT INTO videos(${f.join(',')}) VALUES(${f.map(() => '?').join(',')})`, ...f.map(k => b[k] === '' ? null : b[k]).map((x, i) => (x == null && !['length_sec', 'publish_at', 'published_at', 'youtube_id'].includes(f[i]) ? '' : x)));
    return send(res, 200, { id: Number(r.lastInsertRowid) });
  }
  let mm;
  if ((mm = p.match(/^\/api\/videos\/(\d+)$/))) {
    const id = +mm[1];
    if (m === 'PUT') {
      const b = await readBody(req); if (b.status && !STATUSES.includes(b.status)) return send(res, 400, { error: 'bad status' });
      const f = VIDEO_FIELDS.filter(k => b[k] !== undefined); if (!f.length) return send(res, 400, { error: 'nothing to update' });
      run(`UPDATE videos SET ${f.map(k => k + '=?').join(',')} WHERE id=?`, ...f.map(k => b[k] === '' && ['length_sec', 'publish_at', 'published_at', 'youtube_id'].includes(k) ? null : b[k]), id); return send(res, 200, { ok: true });
    }
    if (m === 'DELETE') { run('DELETE FROM videos WHERE id=?', id); return send(res, 200, { ok: true }); }
    if (m === 'GET') return send(res, 200, { video: get('SELECT * FROM videos WHERE id=?', id), snapshots: all('SELECT * FROM snapshots WHERE video_id=? ORDER BY taken_at', id) });
  }
  if (p === '/api/snapshots' && m === 'POST') { const b = await readBody(req); sync.addSnapshot(b.video_id, 'manual', b); return send(res, 200, { ok: true }); }
  if (p === '/api/history') return send(res, 200, { published: all("SELECT id,title,video_url,platform,published_at FROM videos WHERE published_at IS NOT NULL ORDER BY published_at DESC"), attempts: all('SELECT * FROM publish_log ORDER BY id DESC LIMIT 100') });
  if (p === '/api/reports') return send(res, 200, all('SELECT * FROM reports ORDER BY id DESC'));
  if ((mm = p.match(/^\/api\/reports\/(\d+)$/)) && m === 'DELETE') { run('DELETE FROM reports WHERE id=?', +mm[1]); return send(res, 200, { ok: true }); }
  if (p === '/api/scripts' && m === 'GET') return send(res, 200, all('SELECT * FROM scripts ORDER BY id DESC'));
  if ((mm = p.match(/^\/api\/scripts\/(\d+)$/)) && m === 'PUT') { const b = await readBody(req); run('UPDATE scripts SET body=?, approved=? WHERE id=?', b.body, b.approved ? 1 : 0, +mm[1]); if (b.approved && b.video_id) run("UPDATE videos SET script=?, status=CASE WHEN status IN ('Idea','Script Needed') THEN 'In Production' ELSE status END WHERE id=?", b.body, b.video_id); return send(res, 200, { ok: true }); }

  // sync (no Claude)
  if (p === '/api/sync/buffer' && m === 'POST') return send(res, 200, await sync.syncBuffer());
  if (p === '/api/sync/youtube' && m === 'POST') return send(res, 200, await sync.syncYouTube());
  if (p === '/api/sync/all' && m === 'POST') return send(res, 200, { buffer: await sync.syncBuffer(), youtube: await sync.syncYouTube() });
  if (p === '/api/sync/status') return send(res, 200, { ...sync.lastSync(), log: all('SELECT * FROM sync_log ORDER BY id DESC LIMIT 20') });
  if (p === '/api/test/buffer' && m === 'POST') { try { return send(res, 200, await buffer.testConnection()); } catch (e) { return send(res, 200, { ok: false, error: e.message }); } }

  // publishing: manual confirm required
  if (p === '/api/publish' && m === 'POST') {
    const b = await readBody(req); if (b.confirm !== true) return send(res, 400, { error: 'confirm:true required — nothing was sent' });
    const v = get('SELECT * FROM videos WHERE id=?', b.video_id); if (!v) return send(res, 404, { error: 'video not found' });
    const log = (ok, msg, pid) => run('INSERT INTO publish_log(video_id,platform,ok,message,buffer_post_id) VALUES(?,?,?,?,?)', v.id, 'YouTube', ok, msg, pid || null);
    try {
      const ch = getSetting('buffer_youtube_channel_id'); if (!ch) throw new Error('Buffer YouTube channel ID not set (Settings → Buffer).');
      if (!b.dueAt) throw new Error('Choose a date and time.'); if (Date.parse(b.dueAt) <= Date.now()) throw new Error('Time must be in the future.');
      if (!v.video_url && !v.source_link) throw new Error('This video has no file/source link.');
      const input = { channelId: ch, schedulingType: 'automatic', mode: 'customScheduled', dueAt: b.dueAt, text: `${b.description || v.description}\n${b.hashtags || v.hashtags}`.trim(),
        assets: [{ video: { url: v.source_link || v.video_url } }], metadata: { youtube: { type: 'short', title: b.title || v.title, categoryId: '27', privacy: 'public', madeForKids: false, isAiGenerated: true } } };
      const r = await buffer.createPost(input);
      if (r?.message) throw new Error(r.message);
      const pid = r?.post?.id; run("UPDATE videos SET status='Scheduled', publish_at=?, buffer_post_id=?, title=COALESCE(NULLIF(?,''),title) WHERE id=?", b.dueAt.slice(0, 19).replace('T', ' '), pid || null, b.title || '', v.id);
      log(1, 'Sent to Buffer', pid); return send(res, 200, { ok: true, post_id: pid });
    } catch (e) { log(0, e.message); return send(res, 200, { ok: false, error: e.message }); }
  }

  // ---- Studio Lab (no AI) ----
  if (p === '/api/studio/checklist-items') return send(res, 200, studio.CHECKLIST);
  if (p === '/api/studio/projects' && m === 'GET') return send(res, 200, all('SELECT * FROM projects ORDER BY id DESC').map(pr => ({ ...pr, versions: all('SELECT * FROM versions WHERE project_id=? ORDER BY id', pr.id).map(v => ({ ...v, tech: v.tech ? JSON.parse(v.tech) : null, settings: JSON.parse(v.settings || '{}') })) })));
  if (p === '/api/studio/projects' && m === 'POST') { const b = await readBody(req); if (!b.name) return send(res, 400, { error: 'name required' }); return send(res, 200, { id: Number(run('INSERT INTO projects(name,notes) VALUES(?,?)', b.name, b.notes || '').lastInsertRowid) }); }
  if ((mm = p.match(/^\/api\/studio\/projects\/(\d+)$/))) {
    if (m === 'PUT') { const b = await readBody(req); run('UPDATE projects SET name=COALESCE(?,name), notes=COALESCE(?,notes) WHERE id=?', b.name ?? null, b.notes ?? null, +mm[1]); return send(res, 200, { ok: true }); }
    if (m === 'DELETE') { run('DELETE FROM projects WHERE id=?', +mm[1]); return send(res, 200, { ok: true, note: 'Project records removed; uploaded files stay on disk and are never deleted.' }); }
  }
  if ((mm = p.match(/^\/api\/studio\/projects\/(\d+)\/duplicate$/)) && m === 'POST') {
    const src = get('SELECT * FROM projects WHERE id=?', +mm[1]); if (!src) return send(res, 404, { error: 'not found' });
    const np = Number(run('INSERT INTO projects(name,notes,duplicated_from) VALUES(?,?,?)', src.name + ' (copy)', src.notes, src.id).lastInsertRowid);
    for (const v of all('SELECT * FROM versions WHERE project_id=?', src.id)) run('INSERT INTO versions(project_id,label,kind,file_name,source_link,changes,settings,notes,tech) VALUES(?,?,?,?,?,?,?,?,?)', np, v.label, v.kind, v.file_name, v.source_link, v.changes, v.settings, v.notes, v.tech); // same file reference, files never copied or modified
    return send(res, 200, { id: np });
  }
  if (p === '/api/studio/upload' && m === 'POST') { const pid = +q.get('project'); if (!get('SELECT id FROM projects WHERE id=?', pid)) return send(res, 400, { error: 'choose a project first' }); return send(res, 200, await studio.saveUpload(req, q.get('name') || '', pid, q.get('label'))); }
  if (p === '/api/studio/versions' && m === 'POST') { // link / no-file version
    const b = await readBody(req); if (!b.project_id || !b.label) return send(res, 400, { error: 'project_id and label required' });
    return send(res, 200, { id: Number(run('INSERT INTO versions(project_id,label,kind,source_link,changes,settings,notes,video_id) VALUES(?,?,?,?,?,?,?,?)', b.project_id, b.label, b.kind || 'experimental', b.source_link || '', b.changes || '', JSON.stringify(b.settings || {}), b.notes || '', b.video_id || null).lastInsertRowid) });
  }
  if ((mm = p.match(/^\/api\/studio\/versions\/(\d+)$/))) {
    const id = +mm[1];
    if (m === 'PUT') {
      const b = await readBody(req), f = ['label', 'changes', 'notes', 'quality_notes', 'source_link', 'favorite', 'video_id'].filter(k => b[k] !== undefined);
      if (b.settings !== undefined) { run('UPDATE versions SET settings=? WHERE id=?', JSON.stringify(b.settings), id); }
      if (f.length) run(`UPDATE versions SET ${f.map(k => k + '=?').join(',')} WHERE id=?`, ...f.map(k => (b[k] === '' && k === 'video_id' ? null : b[k])), id);
      if (b.approved !== undefined) {
        if (b.approved) { const items = all('SELECT * FROM checklist WHERE version_id=? AND checked=1', id).length; if (items < studio.CHECKLIST.length && !b.override) return send(res, 400, { error: `Checklist incomplete (${items}/${studio.CHECKLIST.length}). Complete it, or approve with override.` }); run('UPDATE versions SET approved=0 WHERE project_id=(SELECT project_id FROM versions WHERE id=?)', id); }
        run('UPDATE versions SET approved=? WHERE id=?', b.approved ? 1 : 0, id);
      }
      return send(res, 200, { ok: true });
    }
    if (m === 'DELETE') { run('DELETE FROM versions WHERE id=?', id); return send(res, 200, { ok: true, note: 'Record removed; the media file is kept on disk.' }); }
    if (m === 'GET') { const v = get('SELECT * FROM versions WHERE id=?', id); return send(res, 200, { ...v, tech: v.tech ? JSON.parse(v.tech) : null, checklist: Object.fromEntries(all('SELECT item, checked FROM checklist WHERE version_id=?', id).map(r => [r.item, !!r.checked])) }); }
  }
  if ((mm = p.match(/^\/api\/studio\/versions\/(\d+)\/checklist$/)) && m === 'PUT') { const b = await readBody(req); if (!studio.CHECKLIST.includes(b.item)) return send(res, 400, { error: 'unknown item' }); run('INSERT INTO checklist(version_id,item,checked) VALUES(?,?,?) ON CONFLICT(version_id,item) DO UPDATE SET checked=excluded.checked', +mm[1], b.item, b.checked ? 1 : 0); return send(res, 200, { ok: true }); }
  if ((mm = p.match(/^\/api\/studio\/versions\/(\d+)\/reprobe$/)) && m === 'POST') { const v = get('SELECT * FROM versions WHERE id=?', +mm[1]); if (!v?.file_name) return send(res, 400, { error: 'no file' }); const t = await studio.probe(studio.filePath(v.file_name)); run('UPDATE versions SET tech=? WHERE id=?', JSON.stringify(t), v.id); return send(res, 200, t); }

  if ((mm = p.match(/^\/api\/studio\/versions\/(\d+)\/ops$/))) {
    const id = +mm[1];
    if (m === 'GET') return send(res, 200, all('SELECT * FROM edit_ops WHERE version_id=? ORDER BY id', id).map(o => ({ ...o, params: JSON.parse(o.params || '{}') })));
    if (m === 'POST') { const b = await readBody(req); try { const o = studio.validateOp(b.kind, b); return send(res, 200, { id: Number(run('INSERT INTO edit_ops(version_id,kind,start_s,end_s,params) VALUES(?,?,?,?,?)', id, b.kind, o.start_s, o.end_s, o.params).lastInsertRowid) }); } catch (e) { return send(res, 400, { error: e.message }); } }
  }
  if ((mm = p.match(/^\/api\/studio\/ops\/(\d+)$/)) && m === 'DELETE') { run('DELETE FROM edit_ops WHERE id=?', +mm[1]); return send(res, 200, { ok: true }); }
  if ((mm = p.match(/^\/api\/studio\/versions\/(\d+)\/render-edits$/)) && m === 'POST') { try { return send(res, 200, { export_id: studio.startEditRender(+mm[1]) }); } catch (e) { return send(res, 400, { error: e.message }); } }
  if ((mm = p.match(/^\/api\/studio\/versions\/(\d+)\/strip$/))) { const f = await studio.stripFor(+mm[1]).catch(() => null); if (!f) return send(res, 404, { error: 'no strip' }); res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'max-age=3600' }); return fs.createReadStream(f).pipe(res); }
  if (p === '/api/studio/compare' && m === 'POST') { const b = await readBody(req); try { return send(res, 200, await studio.compareVersions(+b.a, +b.b)); } catch (e) { return send(res, 200, { error: e.message }); } }
  if ((mm = p.match(/^\/api\/studio\/versions\/(\d+)\/export$/)) && m === 'POST') { const b = await readBody(req); try { return send(res, 200, { export_id: studio.startExport(+mm[1], b) }); } catch (e) { return send(res, 400, { error: e.message }); } }
  if (p === '/api/studio/exports') return send(res, 200, all('SELECT * FROM exports ORDER BY id DESC LIMIT 50'));
  if (p === '/api/studio/experiments' && m === 'GET') return send(res, 200, all('SELECT * FROM experiments ORDER BY id DESC').map(e => ({ ...e, version_ids: all('SELECT version_id FROM experiment_versions WHERE experiment_id=?', e.id).map(r => r.version_id), project: get('SELECT name FROM projects WHERE id=?', e.project_id)?.name || null })));
  if (p === '/api/studio/experiments' && m === 'POST') { const b = await readBody(req); if (!b.name) return send(res, 400, { error: 'name required' }); const id = Number(run('INSERT INTO experiments(name,project_id,hypothesis,changed,tested_at) VALUES(?,?,?,?,?)', b.name, b.project_id || null, b.hypothesis || '', b.changed || '', b.tested_at || new Date().toISOString().slice(0, 10)).lastInsertRowid); for (const vid of b.version_ids || []) run('INSERT OR IGNORE INTO experiment_versions VALUES(?,?)', id, vid); return send(res, 200, { id }); }
  if ((mm = p.match(/^\/api\/studio\/experiments\/(\d+)$/))) {
    const id = +mm[1];
    if (m === 'PUT') { const b = await readBody(req), f = ['name', 'hypothesis', 'changed', 'tested_at', 'selected_version_id', 'conclusion'].filter(k => b[k] !== undefined); if (f.length) run(`UPDATE experiments SET ${f.map(k => k + '=?').join(',')} WHERE id=?`, ...f.map(k => b[k]), id); if (b.version_ids) { run('DELETE FROM experiment_versions WHERE experiment_id=?', id); for (const vid of b.version_ids) run('INSERT OR IGNORE INTO experiment_versions VALUES(?,?)', id, vid); } return send(res, 200, { ok: true }); }
    if (m === 'DELETE') { run('DELETE FROM experiments WHERE id=?', id); return send(res, 200, { ok: true }); }
    if (m === 'GET') return send(res, 200, studio.abResults(id));
  }
  if ((mm = p.match(/^\/api\/studio\/experiments\/(\d+)\/duplicate$/)) && m === 'POST') { const e = get('SELECT * FROM experiments WHERE id=?', +mm[1]); const id = Number(run('INSERT INTO experiments(name,project_id,hypothesis,changed) VALUES(?,?,?,?)', e.name + ' (copy)', e.project_id, e.hypothesis, e.changed).lastInsertRowid); for (const r of all('SELECT version_id FROM experiment_versions WHERE experiment_id=?', e.id)) run('INSERT INTO experiment_versions VALUES(?,?)', id, r.version_id); return send(res, 200, { id }); }

  // Claude buttons
  if ((mm = p.match(/^\/api\/claude\/([\w-]+)$/)) && m === 'POST') {
    const button = mm[1];
    if (!CLAUDE_BUTTONS[button]) return send(res, 404, { error: 'unknown action' });
    const b = await readBody(req);
    if (b.confirm !== true || req.headers['x-manual-click'] !== button) return send(res, 400, { error: 'This action only runs from its button press. No Claude call was made.' });
    try { return send(res, 200, await claudeAction(button, b)); } catch (e) { return send(res, ['NO_KEY', 'NO_DATA'].includes(e.code) ? 400 : 502, { error: e.message }); }
  }
  if (p === '/api/usage') {
    const rows = all('SELECT * FROM claude_usage ORDER BY id DESC LIMIT 200');
    return send(res, 200, { calls: get('SELECT COUNT(*) c FROM claude_usage').c, input_tokens: get('SELECT COALESCE(SUM(input_tokens),0) s FROM claude_usage').s, output_tokens: get('SELECT COALESCE(SUM(output_tokens),0) s FROM claude_usage').s, est_cost: get('SELECT COALESCE(SUM(est_cost),0) s FROM claude_usage').s, by_button: all('SELECT trigger_button, COUNT(*) calls, SUM(input_tokens) input_tokens, SUM(output_tokens) output_tokens, SUM(est_cost) est_cost FROM claude_usage GROUP BY trigger_button'), history: rows, note: 'Token counts come from Anthropic responses. Cost is an estimate from the per-million prices in Settings.' });
  }
  if (p === '/api/settings' && m === 'GET') return send(res, 200, { settings: publicSettings(), db_path: process.env.DASH_DB || 'data/dashboard.sqlite' });
  if (p === '/api/settings' && m === 'PUT') {
    const b = await readBody(req);
    for (const [k, v] of Object.entries(b)) { if (!/^[a-z_]+$/.test(k)) continue; if (SECRET_KEYS.has(k) && (v === '' || v === '••• set')) continue; setSetting(k, v); }
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: 'not found' });
}
function login(res, uid) {
  const token = crypto.randomBytes(32).toString('hex'); run('INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)', token, uid, Date.now() + 7 * 86400000);
  return send(res, 200, { ok: true }, { 'set-cookie': `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800` });
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/media/')) { if (!session(req)) { res.writeHead(401); return res.end(); } return studio.streamMedia(req, res, decodeURIComponent(url.pathname.slice(7))); }
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    let f = path.normalize(path.join(PUB, url.pathname === '/' ? 'index.html' : url.pathname));
    if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(PUB, 'index.html');
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'content-security-policy': "default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'", 'x-frame-options': 'DENY' });
    fs.createReadStream(f).pipe(res);
  } catch (e) { console.error(e); send(res, 500, { error: String(e.message) }); }
});
if (require.main === module) server.listen(PORT, HOST, () => console.log(`Shorts Command Center → http://${HOST}:${PORT}`));
module.exports = { server };
