import { S, ACT, api, esc, icon, toast, roleName, ROLE_COLORS } from './core.js';
import { refresh } from './app.js';
export async function load() { S.data.settings = await api('/settings'); S.data.health = await api('/health'); }
export function view() {
  const s = S.data.settings, h = S.data.health, pv = h.provider, rd = h.render;
  const row = (ok, name, detail) => `<div class="row" style="padding:10px 0;border-top:1px solid var(--line2)"><i class="dot ${ok ? '' : 'err'}"></i><b style="width:200px">${name}</b><span class="${ok ? 'mut' : ''}" style="${ok ? '' : 'color:#ff9db0'}">${esc(detail)}</span></div>`;
  return `<div class="sec-h"><h1>Settings</h1><div class="sp"></div><button class="btn pri" data-act="saveSettings">${icon('check')} Save settings</button></div>
  <div class="grid g2" style="margin-bottom:16px">
   <div class="card"><h3>${icon('bot')} Model provider</h3><div class="col">
     <div><label class="f">Provider</label><select class="in" id="s-prov"><option value="auto" ${s.provider === 'auto' ? 'selected' : ''}>Auto (API key → Claude CLI)</option><option value="anthropic" ${s.provider === 'anthropic' ? 'selected' : ''}>Anthropic API (ANTHROPIC_API_KEY)</option><option value="claude-cli" ${s.provider === 'claude-cli' ? 'selected' : ''}>Claude Code CLI (claude -p)</option></select></div>
     <div class="mut sm">API keys are read from the server environment only and never stored in the database or sent to the browser.</div>
     <div class="grid g2"><div><label class="f">Parallel model calls</label><input class="in" id="s-par" type="number" min="1" max="12" value="${s.max_parallel_llm}"></div><div><label class="f">Model-call budget / project</label><input class="in" id="s-max" type="number" min="20" value="${s.max_llm_calls}"></div></div></div></div>
   <div class="card"><h3>${icon('zap')} Integrations</h3>
     ${row(!!pv.resolved, 'Model provider', pv.resolved ? `connected via ${pv.resolved}` : pv.problem)}${row(pv.anthropicKey, 'Anthropic API key', pv.anthropicKey ? 'ANTHROPIC_API_KEY is set' : 'not set (optional if the Claude CLI is available)')}${row(!!pv.claudeCli, 'Claude Code CLI', pv.claudeCli || 'not found on PATH')}
     ${row(rd.ffmpeg, 'ffmpeg (MP4 encoding)', rd.ffmpeg ? 'available' : 'missing — install ffmpeg')}${row(rd.chromium, 'Playwright / Chromium (frame rendering)', rd.chromium ? 'available' : 'missing — run npm install && npx playwright install chromium')}
     ${row(h.buffer.token && h.buffer.publicUrl, 'Buffer (publishing)', h.buffer.token ? (h.buffer.publicUrl ? 'token and public URL set (not verified against live Buffer)' : 'token set, but STUDIO_PUBLIC_URL is missing') : 'optional — set BUFFER_ACCESS_TOKEN and STUDIO_PUBLIC_URL')}
     <div class="row" style="padding:10px 0;border-top:1px solid var(--line2)"><i class="dot off"></i><b style="width:200px">Audio / voice</b><span class="mut">not connected — this build renders silent video with burned-in subtitles</span></div>
     <div class="mut sm" style="margin-top:8px">Node ${esc(h.node)} · data: ${esc(h.dataDir)}</div></div></div>
  <div class="card" style="margin-bottom:16px"><h3>${icon('agents')} Agents — model &amp; concurrency</h3><div class="grid g4">${s.roles.map((r) => `<div class="card" style="padding:14px;border-color:${ROLE_COLORS[r.id]}55"><b style="color:${ROLE_COLORS[r.id]}">${esc(r.name)}</b><div style="margin-top:10px"><label class="f">Model</label><select class="in s-model" data-r="${r.id}">${['haiku', 'sonnet', 'opus'].map((m) => `<option ${(s.models[r.id] || r.model) === m ? 'selected' : ''}>${m}</option>`).join('')}</select></div><div style="margin-top:8px"><label class="f">Concurrent tasks</label><input class="in s-conc" data-r="${r.id}" type="number" min="1" max="4" value="${s.concurrency[r.id] || r.concurrency}"></div></div>`).join('')}</div></div>
  <div class="card"><h3>${icon('film')} New-project defaults</h3><div class="grid g4">${[['width', 'Width'], ['height', 'Height'], ['fps', 'FPS'], ['target_scenes', 'Scenes'], ['scene_seconds', 'Seconds / scene']].map(([k, l]) => `<div><label class="f">${l}</label><input class="in s-def" data-k="${k}" type="number" value="${s.defaults[k]}"></div>`).join('')}</div><div class="mut sm" style="margin-top:8px">A skill's front-matter (fps, resolution) overrides these for projects that use it.</div></div>`;
}
ACT.saveSettings = async () => {
  const models = {}, concurrency = {}, defaults = {};
  document.querySelectorAll('.s-model').forEach((e) => (models[e.dataset.r] = e.value)); document.querySelectorAll('.s-conc').forEach((e) => (concurrency[e.dataset.r] = Number(e.value))); document.querySelectorAll('.s-def').forEach((e) => (defaults[e.dataset.k] = Number(e.value)));
  await api('/settings', { method: 'PUT', body: { provider: document.getElementById('s-prov').value, models, concurrency, defaults, max_llm_calls: Number(document.getElementById('s-max').value), max_parallel_llm: Number(document.getElementById('s-par').value) } }); toast('Settings saved — applied to new agent turns'); refresh(true);
};
