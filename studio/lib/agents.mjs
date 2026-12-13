// Multi-agent orchestrator. Each agent is a real LLM-driven worker that executes tasks from a persistent queue,
// acts only through tools (file store, messaging, delegation, render, QC), and is controllable (pause/resume/restart/stop).
import fs from 'node:fs';
import path from 'node:path';
import { all, get, run, now, uid, J, setting } from './db.mjs';
import { emit, changed } from './events.mjs';
import { complete, providerStatus } from './llm.mjs';
import { listFiles, readFile, writeFile } from './files.mjs';
import { getSkill, skillContextFor, skillConfig } from './skills.mjs';
import { enqueueRender, waitRender, assembleFinal } from './render.mjs';
import { runQC } from './qcrun.mjs';
import { sceneIds, sceneStatus, projectRow, projectSettings } from './scene.mjs';
import { ROOT } from './db.mjs';

const ENGINE_DOC = fs.readFileSync(path.join(ROOT, 'lib/engine-doc.md'), 'utf8');

const COMMON_TOOLS = `list_files {prefix?} | read_file {path, version?} | write_file {path, content, note?} | read_skill {skill?, file?} | project_status {} | send_message {to, text} (to = role id or "user") | create_task {agent, title, description, depends_on?: [taskId|key], key?} | report_progress {percent, note?} | report_problem {text} | finish {summary, status?: "done"|"blocked"}`;

export const ROLES = {
  director: {
    name: 'Director Agent', color: '#a855f7', icon: 'crown', model: 'sonnet', concurrency: 1,
    write: ['notes/', 'plan/'], extra: '',
    duty: `You oversee production: analyse the brief, plan, assign tasks to specialists with dependencies, monitor progress, and resolve failures/conflicts.
STANDARD PIPELINE (create tasks with create_task; use "key" names so later tasks can list them in depends_on):
 Phase 1 (your first task): create ONE task key "script" for the script agent (write script/script.md and script/scenes.json for the brief, honoring the project's target scene count and seconds per scene), and ONE follow-up task key "plan2" assigned to YOURSELF (agent "director", depends_on ["script"]) titled "Plan production from script". Then finish.
 Phase 2 (task "Plan production from script"): read_file script/scenes.json, then create: one task per character (agent "character", depends_on ["script"]; creates characters/<id>.json), one task per location (agent "environment", depends_on ["script"]; creates environments/<id>.json), one task per scene (agent "animation", depends_on that scene's character+environment task ids; creates scenes/<scene_id>.json), one QC task per scene (agent "qc", depends_on that scene's animation task; render, inspect, repair, re-test until it passes), and ONE final task (agent "editor", depends_on every QC task: assemble the final video). Give every task a precise description naming exact file paths and ids. Then finish.
 Later tasks you receive: failure resolution or user change requests — read project_status and the failed task, then create the minimal corrective tasks (re-run, reassign, or split). Never redo finished work unnecessarily.
You cannot write scene/character/environment files yourself; delegate. You may send_message to coordinate and settle disagreements between agents.`,
    tools: COMMON_TOOLS,
  },
  script: {
    name: 'Script Agent', color: '#38bdf8', icon: 'script', model: 'sonnet', concurrency: 1,
    write: ['script/', 'notes/'],
    duty: `You write the script, dialogue and scene breakdown, and keep story continuity. Write script/scenes.json (exact format in the engine doc; scene ids scene_01, scene_02…; character ids and location ids snake_case, they become file names) and script/script.md (readable screenplay). Respect the target scene count and seconds per scene from the project settings; keep dialogue short enough to fit each scene (about 2.5 words per second). Every scene must name an "environment" id from "locations" and the character ids present. Then finish.`,
    tools: COMMON_TOOLS,
  },
  character: {
    name: 'Character Agent', color: '#34d399', icon: 'user', model: 'sonnet', concurrency: 1,
    write: ['characters/', 'notes/'],
    duty: `You design and maintain character sheets so characters stay consistent (hair, skin, outfit, rig, required parts). Write characters/<id>.json exactly per the engine doc (all 6 parts, all 5 rig joints, valid hair style, hex colors). Read script/scenes.json for the character's description and keep the design faithful to it. If QC or another agent reports a broken character, repair the sheet (never delete parts). Then finish.`,
    tools: COMMON_TOOLS,
  },
  animation: {
    name: 'Animation Agent', color: '#f97316', icon: 'run', model: 'sonnet', concurrency: 2,
    write: ['scenes/', 'notes/'],
    duty: `You build character movement and stage each scene. For your assigned scene: read script/scenes.json, the environment file, and the character sheets, then write scenes/<scene_id>.json: place characters on the ground (feet y >= ground y), cover the full duration with clips (no position jumps between clips), time the dialogue (about 2.5 words/second, inside the duration), set camera keyframes that keep speakers in frame, and set the transition. You may render_scene to preview the result. If an environment or character file is missing/wrong, send_message or create_task for its owner instead of editing it. Then finish.`,
    tools: COMMON_TOOLS + ' | render_scene {scene}',
  },
  environment: {
    name: 'Environment Agent', color: '#fbbf24', icon: 'cube', model: 'sonnet', concurrency: 1,
    write: ['environments/', 'notes/'],
    duty: `You build environments: backgrounds, props, lighting and scene layouts. Write environments/<id>.json per the engine doc: sky/ground/layers for a believable backdrop (always a ground; sky or backdrop layers), 3–7 props that fit the location, correct lighting.ambient (0.6–1.1 normal), props standing on the ground (bottom y >= ground y) unless "onGround": false. Read script/scenes.json for the location's description and the mood of its scenes. Then finish.`,
    tools: COMMON_TOOLS,
  },
  qc: {
    name: 'Quality Control Agent', color: '#f43f5e', icon: 'shield', model: 'sonnet', concurrency: 2,
    write: ['characters/', 'environments/', 'scenes/', 'notes/'],
    duty: `You are the quality gate. For your assigned scene: loop { render_scene → run_qc }. run_qc inspects the real spec and the real rendered frames (missing body parts, broken rigs, hairstyle/appearance consistency, floating objects, clipping, camera, unfinished scenes, missing backgrounds, lighting, artifacts, transitions, glitches). If it fails: read the issue messages and hints, read the offending files, REPAIR them with write_file (you may patch characters/, environments/ and scenes/), then render_scene and run_qc again. A scene is only done when run_qc returns passed:true for the CURRENT version — a successful render alone means nothing. Stop after the max rounds (given in project settings) and finish with status "blocked" explaining what could not be fixed; also report_problem so the Director can intervene. Make minimal, targeted edits; never delete characters or dialogue to dodge a check.`,
    tools: COMMON_TOOLS + ' | render_scene {scene} | run_qc {scene}',
  },
  editor: {
    name: 'Editing & Rendering Agent', color: '#8b5cf6', icon: 'film', model: 'haiku', concurrency: 1,
    write: ['notes/', 'edit/'],
    duty: `You handle final editing and rendering. Call project_status; if every scene is "passed", call assemble_final (it concatenates the QC-passed renders in order and produces the final MP4). If any scene is not passed, do NOT force it: create_task for the qc agent (or send_message the director) describing exactly which scenes block you, then finish with status "blocked". When assemble_final succeeds, finish with the result.`,
    tools: COMMON_TOOLS + ' | assemble_final {} | render_scene {scene}',
  },
};
export const ROLE_IDS = Object.keys(ROLES);

/* ------------------------- runtime state ------------------------- */
const running = new Map(); // taskId -> { ctrl, role, pid }
const lastActivity = new Map(); // `${pid}:${role}` -> {text, ts}
const llmCalls = new Map(); // pid -> count
function setActivity(pid, role, text) { lastActivity.set(pid + ':' + role, { text, ts: now() }); }
export const getActivity = (pid, role) => lastActivity.get(pid + ':' + role) || null;

export function agentFlags(pid, role) { const r = get('SELECT * FROM agent_state WHERE project_id=? AND role=?', pid, role); return { paused: !!(r && r.paused), stopped: !!(r && r.stopped) }; }
function setFlags(pid, role, f) { run('INSERT INTO agent_state(project_id,role,paused,stopped) VALUES(?,?,0,0) ON CONFLICT DO NOTHING', pid, role); if (f.paused != null) run('UPDATE agent_state SET paused=? WHERE project_id=? AND role=?', f.paused ? 1 : 0, pid, role); if (f.stopped != null) run('UPDATE agent_state SET stopped=? WHERE project_id=? AND role=?', f.stopped ? 1 : 0, pid, role); }

/* ------------------------- tasks ------------------------- */
export function createTask({ pid, agent, title, description = '', depends_on = [], key = null, created_by = 'system', parent_id = null }) {
  if (!ROLES[agent]) throw new Error(`unknown agent "${agent}". Valid: ${ROLE_IDS.join(', ')}`);
  const count = get('SELECT count(*) c FROM tasks WHERE project_id=?', pid).c;
  if (count >= 80) throw new Error('task limit (80) reached for this project');
  const deps = [];
  for (const d of Array.isArray(depends_on) ? depends_on : [depends_on].filter(Boolean)) {
    const t = get('SELECT id FROM tasks WHERE project_id=? AND (id=? OR key=?) ORDER BY created_at DESC LIMIT 1', pid, d, d);
    if (!t) throw new Error(`depends_on "${d}" does not match any task id or key`);
    deps.push(t.id);
  }
  if (key && get('SELECT id FROM tasks WHERE project_id=? AND key=?', pid, key)) key = key + '_' + Math.random().toString(36).slice(2, 5);
  const id = uid('task');
  run('INSERT INTO tasks(id,project_id,agent,key,title,description,status,depends_on,parent_id,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)', id, pid, agent, key, String(title).slice(0, 160), String(description).slice(0, 4000), 'queued', JSON.stringify(deps), parent_id, created_by, now());
  setFlags(pid, agent, {});
  emit(pid, created_by, 'task', `assigned "${String(title).slice(0, 80)}" to ${ROLES[agent].name}${deps.length ? ` (after ${deps.length} dep${deps.length > 1 ? 's' : ''})` : ''}`, { task: id, to: agent });
  changed('tasks', pid);
  return get('SELECT * FROM tasks WHERE id=?', id);
}

export function startProject(pid) {
  const p = projectRow(pid); if (!p) throw new Error('project not found');
  const st = providerStatus(); if (!st.resolved) throw new Error(st.problem);
  writeFile(pid, 'brief.md', `# ${p.name}\n\n${p.brief}\n`, 'user', 'project brief');
  for (const r of ROLE_IDS) setFlags(pid, r, { paused: false, stopped: false });
  run("UPDATE projects SET status='running', error=NULL, updated_at=? WHERE id=?", now(), pid);
  if (!get('SELECT id FROM tasks WHERE project_id=?', pid)) {
    const s = projectSettings(pid);
    createTask({ pid, agent: 'director', key: 'plan', title: 'Analyse the brief and plan production', created_by: 'user',
      description: `Run Phase 1 of the standard pipeline for this brief. Project settings: target ${s.target_scenes || 3} scenes of about ${s.scene_seconds || 5} seconds each, ${s.width}x${s.height} @ ${s.fps}fps. Tell the script agent these numbers.` });
  }
  emit(pid, 'director', 'milestone', 'Production started'); changed('projects', pid);
}

export function setProjectStatus(pid, status) { run('UPDATE projects SET status=?, updated_at=? WHERE id=?', status, now(), pid); changed('projects', pid); }

export function agentControl(pid, role, action) {
  if (!ROLES[role]) throw new Error('unknown agent');
  if (action === 'pause') { setFlags(pid, role, { paused: true }); emit(pid, 'user', 'control', `paused ${ROLES[role].name}`); }
  else if (action === 'resume') { setFlags(pid, role, { paused: false, stopped: false }); emit(pid, 'user', 'control', `resumed ${ROLES[role].name}`); }
  else if (action === 'stop' || action === 'restart') {
    setFlags(pid, role, { stopped: action === 'stop', paused: false });
    for (const [tid, r] of running) if (r.pid === pid && r.role === role) { r.ctrl.abort(action === 'restart' ? 'restart' : 'stop'); }
    emit(pid, 'user', 'control', `${action === 'stop' ? 'stopped' : 'restarting'} ${ROLES[role].name}`);
  } else throw new Error('unknown action');
  changed('agents', pid);
}
export function projectControl(pid, action) {
  if (action === 'pause') { setProjectStatus(pid, 'paused'); ROLE_IDS.forEach((r) => setFlags(pid, r, { paused: true })); }
  else if (action === 'resume') { ROLE_IDS.forEach((r) => setFlags(pid, r, { paused: false, stopped: false })); setProjectStatus(pid, 'running'); }
  else if (action === 'stop') { for (const [, r] of running) if (r.pid === pid) r.ctrl.abort('stop'); setProjectStatus(pid, 'stopped'); }
  else throw new Error('unknown action');
  emit(pid, 'user', 'control', `project ${action}`); changed('agents', pid);
}

/* ------------------------- prompts ------------------------- */
function systemPrompt(pid, role) {
  const R = ROLES[role], p = projectRow(pid), cfg = skillConfig(p.skill_ids), st = projectSettings(pid);
  const skills = skillContextFor(p.skill_ids, role);
  return `You are the ${R.name} in a multi-agent AI animation studio, working on the project "${p.name}". Other agents: ${ROLE_IDS.filter((r) => r !== role).map((r) => `${r} (${ROLES[r].name})`).join(', ')}.
You act ONLY by calling tools. Each reply must be exactly ONE JSON object and nothing else:
{"thought":"one short sentence","actions":[{"tool":"<name>","args":{...}}, ...]}
Actions run in order; their results come back in the next message. Call "finish" when your task is complete (or blocked). Never claim work you have not done with a tool.
YOUR TOOLS: ${R.tools}
Tool notes: write_file is restricted to your own folders (${R.write.join(', ')}) — to change anything else, create_task/send_message to its owner. create_task depends_on accepts task ids or keys. read_skill with no args lists skills; read_skill {skill, file} reads a skill file.

YOUR ROLE
${R.duty}

PROJECT SETTINGS: ${JSON.stringify({ ...st, max_qc_rounds: cfg.max_qc_rounds || 4, skill_limits: cfg })}

${ENGINE_DOC}
${skills ? `\n=== STUDIO SKILL INSTRUCTIONS (uploaded by the user — these are BINDING; follow them exactly and they override your defaults) ===\n${skills}\n=== END SKILL INSTRUCTIONS ===` : '\n(No skill files are assigned to this project; use sensible defaults.)'}`;
}

function extractJSON(text) {
  const s = text.indexOf('{'); if (s < 0) throw new Error('no JSON object found');
  let depth = 0, inStr = false, esc = false;
  for (let i = s; i < text.length; i++) {
    const ch = text[i];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true; else if (ch === '{') depth++; else if (ch === '}' && --depth === 0) return JSON.parse(text.slice(s, i + 1));
  }
  throw new Error('JSON object is incomplete/unterminated (reply too long or unbalanced braces)');
}

/* ------------------------- tools ------------------------- */
function clip(s, n = 3500) { s = typeof s === 'string' ? s : JSON.stringify(s); return s.length > n ? s.slice(0, n) + `…[truncated ${s.length - n} chars]` : s; }

async function execTool(ctx, tool, a = {}) {
  const { pid, role, task } = ctx; const R = ROLES[role];
  if (!R.tools.includes(tool) && tool !== 'finish') throw new Error(`tool "${tool}" is not available to you. Your tools: ${R.tools}`);
  switch (tool) {
    case 'list_files': return clip(listFiles(pid, a.prefix || '').map((f) => `${f.path} (v${f.version}, ${f.size}B, by ${f.agent})`).join('\n') || '(no files)');
    case 'read_file': { const f = readFile(pid, String(a.path), a.version); if (!f) throw new Error('file not found: ' + a.path); return clip(f.content, 14000); }
    case 'write_file': {
      const pth = String(a.path || '');
      if (!R.write.some((pre) => pth.startsWith(pre))) throw new Error(`you may not write "${pth}". Your folders: ${R.write.join(', ')}. Delegate with create_task or send_message to the owner.`);
      const r = writeFile(pid, pth, a.content, role, a.note || task.title); setActivity(pid, role, `wrote ${pth}`);
      return `ok: ${r.path} v${r.version}${r.unchanged ? ' (unchanged)' : ''}`;
    }
    case 'read_skill': {
      const p = projectRow(pid); const sk = (p.skill_ids || []).map(getSkill).filter((s) => s && s.active && s.agents.includes(role));
      if (!a.skill) return sk.length ? sk.map((s) => `${s.name} — files: ${s.files.map((f) => f.path).join(', ')}`).join('\n') : '(no skills assigned to you)';
      const s = sk.find((x) => x.name === a.skill || x.id === a.skill); if (!s) throw new Error('skill not assigned: ' + a.skill);
      const { skillFile } = await import('./skills.mjs'); const f = skillFile(s.id, a.file || s.parsed.skillMdPath); if (!f) throw new Error('file not found in skill'); return clip(fs.readFileSync(f, 'utf8'), 14000);
    }
    case 'project_status': {
      const scenes = sceneIds(pid).map((id) => { const s = sceneStatus(pid, id); const last = get('SELECT round,status FROM qc_reports WHERE project_id=? AND scene_id=? ORDER BY created_at DESC', pid, id); return `${id}: ${s.status}${s.missing ? ' (missing ' + s.missing.join(', ') + ')' : ''}${last ? ` [qc round ${last.round}: ${last.status}]` : ''}`; });
      const tasks = all('SELECT id,key,agent,title,status FROM tasks WHERE project_id=? ORDER BY created_at', pid).map((t) => `${t.id}${t.key ? '/' + t.key : ''} [${t.agent}] ${t.status}: ${t.title}`);
      return clip(`SCENES:\n${scenes.join('\n') || '(none yet)'}\nTASKS:\n${tasks.join('\n')}`, 6000);
    }
    case 'send_message': {
      const to = String(a.to); if (to !== 'user' && !ROLES[to]) throw new Error('unknown recipient ' + to);
      run('INSERT INTO messages(project_id,from_agent,to_agent,text,ts,task_id) VALUES(?,?,?,?,?,?)', pid, role, to, String(a.text).slice(0, 2000), now(), task.id);
      emit(pid, role, 'message', `→ ${to}: ${String(a.text).slice(0, 160)}`, { to }); changed('messages', pid); return 'sent';
    }
    case 'create_task': {
      const t = createTask({ pid, agent: a.agent, title: a.title, description: a.description || '', depends_on: a.depends_on || [], key: a.key || null, created_by: role, parent_id: task.id });
      return `created task ${t.id}${t.key ? ' (key ' + t.key + ')' : ''} for ${t.agent}`;
    }
    case 'report_progress': { const pr = Math.max(0, Math.min(1, Number(a.percent) / 100)); run('UPDATE tasks SET progress=?, note=? WHERE id=?', pr, a.note || null, task.id); changed('tasks', pid); return 'ok'; }
    case 'report_problem': {
      emit(pid, role, 'error', 'PROBLEM: ' + String(a.text).slice(0, 300), { task: task.id });
      run('INSERT INTO messages(project_id,from_agent,to_agent,text,ts,task_id) VALUES(?,?,?,?,?,?)', pid, role, 'director', 'PROBLEM: ' + String(a.text).slice(0, 1500), now(), task.id); changed('messages', pid); return 'reported to director';
    }
    case 'render_scene': {
      setActivity(pid, role, `rendering ${a.scene}`); const r = enqueueRender(pid, String(a.scene), role); const done = await waitRender(r.id, ctx.signal);
      if (done.status !== 'done') throw new Error('render failed: ' + done.error);
      const an = J(done.analysis, {}); return `rendered ${a.scene}: ${done.frames} frames ${done.width}x${done.height}@${done.fps}fps, renderer warnings: ${(an.warnings || []).join('; ') || 'none'}. Now call run_qc to inspect it.`;
    }
    case 'run_qc': {
      setActivity(pid, role, `inspecting ${a.scene}`); const q = runQC(pid, String(a.scene), role);
      const errs = q.issues.filter((i) => i.severity === 'error'), warns = q.issues.filter((i) => i.severity === 'warn');
      return clip(`QC round ${q.round} for ${a.scene}: ${q.passed ? 'PASSED' : 'FAILED'} (frames analysed: ${q.stats.frames || 0}, median luminance ${q.stats.medianLum}, max frame diff ${q.stats.maxDiff})\nERRORS (${errs.length}):\n${errs.map((i) => `- [${i.check}] ${i.message}${i.hint ? ' FIX: ' + i.hint : ''}`).join('\n') || '(none)'}\nWARNINGS (${warns.length}):\n${warns.map((i) => `- [${i.check}] ${i.message}`).join('\n') || '(none)'}`, 5000);
    }
    case 'assemble_final': { setActivity(pid, role, 'assembling final video'); const r = await assembleFinal(pid, role); return `final video assembled: ${r.output} (${r.frames} frames). Project is awaiting user approval.`; }
    default: throw new Error('unknown tool ' + tool);
  }
}

/* ------------------------- task runner ------------------------- */
async function runTask(task) {
  const pid = task.project_id, role = task.agent, R = ROLES[role];
  const ctrl = new AbortController(); running.set(task.id, { ctrl, role, pid });
  const maxTurns = role === 'qc' ? 26 : 16; const ctx = { pid, role, task, signal: ctrl.signal };
  run("UPDATE tasks SET status='running', started_at=?, attempts=attempts+1, progress=0.02, error=NULL WHERE id=?", now(), task.id);
  emit(pid, role, 'task_start', `started "${task.title}"`, { task: task.id }); changed('tasks', pid); setActivity(pid, role, `starting: ${task.title}`);
  try {
    const sys = systemPrompt(pid, role);
    const deps = J(task.depends_on, []).map((d) => get('SELECT agent,title,result FROM tasks WHERE id=?', d)).filter(Boolean);
    const files = listFiles(pid).map((f) => f.path).join(', ');
    let first = `TASK ${task.id}: ${task.title}\n${task.description || ''}\n\nCompleted prerequisite tasks:\n${deps.map((d) => `- [${d.agent}] ${d.title}: ${d.result || ''}`).join('\n') || '(none)'}\n\nProject files now: ${files || '(none)'}\n(The user's brief is in brief.md — read it if you need it.)`;
    const msgs = [{ role: 'user', content: first }]; let bad = 0;
    for (let turn = 1; turn <= maxTurns; turn++) {
      // pause / abort checkpoints
      while (agentFlags(pid, role).paused && !ctrl.signal.aborted) { setActivity(pid, role, 'paused'); await new Promise((r) => setTimeout(r, 600)); }
      if (ctrl.signal.aborted) throw Object.assign(new Error('aborted'), { aborted: ctrl.signal.reason });
      const inbox = all("SELECT * FROM messages WHERE project_id=? AND to_agent=? AND seen=0 ORDER BY id", pid, role);
      if (inbox.length) { run("UPDATE messages SET seen=1 WHERE project_id=? AND to_agent=? AND seen=0", pid, role); msgs[msgs.length - 1].content += `\n\nNEW MESSAGES FOR YOU:\n${inbox.map((m) => `from ${m.from_agent}: ${m.text}`).join('\n')}`; }
      const total = (llmCalls.get(pid) || 0); if (total >= setting('max_llm_calls', 400)) throw new Error(`project reached its model-call budget (${total}). Raise "max_llm_calls" in Settings to continue.`);
      llmCalls.set(pid, total + 1); setActivity(pid, role, `thinking (turn ${turn})`); changed('agents', pid);
      const t0 = Date.now(); let out;
      try { out = await complete({ system: sys, messages: trim(msgs), model: setting('models', {})[role] || R.model, signal: ctrl.signal }); }
      catch (e) { if (ctrl.signal.aborted) throw Object.assign(new Error('aborted'), { aborted: ctrl.signal.reason }); throw e; }
      emit(pid, role, 'llm', `model call ${Date.now() - t0}ms`, { cost: out.cost, ms: Date.now() - t0 });
      let obj;
      try { obj = extractJSON(out.text); } catch (e) {
        if (++bad > 3) throw new Error('agent kept returning invalid JSON: ' + e.message);
        msgs.push({ role: 'assistant', content: out.text }, { role: 'user', content: `Your reply was not a valid single JSON object (${e.message}). Reply again with ONLY {"thought":..., "actions":[...]}.` }); continue;
      }
      bad = 0;
      const actions = obj.actions || (obj.tool ? [{ tool: obj.tool, args: obj.args }] : []);
      if (obj.thought) emit(pid, role, 'thought', String(obj.thought).slice(0, 300));
      const results = []; let finished = null;
      for (const act of actions.slice(0, 8)) {
        if (ctrl.signal.aborted) throw Object.assign(new Error('aborted'), { aborted: ctrl.signal.reason });
        const name = act.tool, args = act.args || {};
        if (name === 'finish') { finished = { summary: String(args.summary || 'done').slice(0, 1500), status: args.status === 'blocked' ? 'blocked' : 'done' }; break; }
        emit(pid, role, 'tool', `${name}${args.path ? ' ' + args.path : args.scene ? ' ' + args.scene : args.agent ? ' → ' + args.agent : ''}`, { tool: name });
        setActivity(pid, role, `${name}${args.path ? ' ' + args.path : args.scene ? ' ' + args.scene : ''}`);
        try { const r = await execTool(ctx, name, args); results.push(`${name}: ${clip(r)}`); const p = get('SELECT progress FROM tasks WHERE id=?', task.id).progress; run('UPDATE tasks SET progress=?, turns=? WHERE id=?', Math.max(p, Math.min(0.92, p + (name === 'write_file' || name === 'run_qc' || name === 'render_scene' ? 0.14 : 0.04))), turn, task.id); }
        catch (e) { if (ctrl.signal.aborted) throw Object.assign(new Error('aborted'), { aborted: ctrl.signal.reason }); results.push(`${name} ERROR: ${e.message}`); emit(pid, role, 'error', `${name} failed: ${e.message}`.slice(0, 300), { task: task.id, tool: name }); }
      }
      changed('tasks', pid);
      if (finished) {
        run("UPDATE tasks SET status=?, result=?, progress=1, finished_at=?, turns=? WHERE id=?", finished.status === 'blocked' ? 'failed' : 'done', finished.summary, now(), turn, task.id);
        if (finished.status === 'blocked') run('UPDATE tasks SET error=? WHERE id=?', 'blocked: ' + finished.summary, task.id);
        emit(pid, role, finished.status === 'blocked' ? 'error' : 'task_done', `${finished.status === 'blocked' ? 'BLOCKED' : 'completed'} "${task.title}": ${finished.summary.slice(0, 200)}`, { task: task.id });
        setActivity(pid, role, finished.status === 'blocked' ? 'blocked' : 'idle'); return;
      }
      msgs.push({ role: 'assistant', content: out.text }, { role: 'user', content: `TOOL RESULTS:\n${results.join('\n\n') || '(no actions were given — call tools or finish)'}\n\nContinue your task. Call finish when done.` });
    }
    throw new Error(`ran out of turns (${maxTurns}) without finishing`);
  } catch (e) {
    const abortedBy = e.aborted;
    if (abortedBy === 'restart') { run("UPDATE tasks SET status='queued', progress=0, attempts=0 WHERE id=?", task.id); emit(pid, role, 'control', `task "${task.title}" restarted`); }
    else if (abortedBy === 'stop') { run("UPDATE tasks SET status='cancelled', error='stopped by user', finished_at=? WHERE id=?", now(), task.id); emit(pid, role, 'control', `task "${task.title}" stopped`); }
    else {
      const t = get('SELECT attempts FROM tasks WHERE id=?', task.id); const transient = /timed out|ECONN|fetch failed|429|529|overloaded|500|502|503/i.test(e.message);
      if (transient && t.attempts < 3) { run("UPDATE tasks SET status='queued', error=? WHERE id=?", 'retrying: ' + e.message.slice(0, 200), task.id); emit(pid, role, 'error', `transient error, will retry: ${e.message.slice(0, 160)}`, { task: task.id }); await new Promise((r) => setTimeout(r, 4000)); }
      else { run("UPDATE tasks SET status='failed', error=?, finished_at=? WHERE id=?", e.message.slice(0, 500), now(), task.id); emit(pid, role, 'error', `task "${task.title}" failed: ${e.message.slice(0, 250)}`, { task: task.id }); }
    }
    setActivity(pid, role, 'idle');
  } finally { running.delete(task.id); changed('tasks', pid); changed('agents', pid); }
}
function trim(msgs) {
  let n = msgs.reduce((a, m) => a + m.content.length, 0); if (n < 90000) return msgs;
  const keep = [msgs[0]]; const rest = msgs.slice(1); while (rest.length > 6 && n > 70000) { const a = rest.shift(), b = rest.shift(); n -= a.content.length + b.content.length; }
  return [...keep, { role: 'user', content: '(earlier turns trimmed for length)' }, ...rest].reduce((acc, m) => { const l = acc[acc.length - 1]; if (l && l.role === m.role) l.content += '\n' + m.content; else acc.push({ ...m }); return acc; }, []);
}

/* ------------------------- scheduler ------------------------- */
const supervised = new Map(); // pid -> {failures:Set, idle:number}
export function startScheduler() {
  run("UPDATE tasks SET status='queued' WHERE status='running'"); // recover from a server restart
  setInterval(tick, 900);
}
function depsState(t) {
  const deps = J(t.depends_on, []); let ready = true, dead = null;
  for (const d of deps) { const x = get('SELECT status,title FROM tasks WHERE id=?', d); if (!x) continue; if (x.status === 'failed' || x.status === 'cancelled') dead = x; else if (x.status !== 'done') ready = false; }
  return { ready, dead };
}
function tick() {
  for (const p of all("SELECT id FROM projects WHERE status='running'")) {
    const pid = p.id;
    // block tasks whose dependencies failed
    for (const t of all("SELECT * FROM tasks WHERE project_id=? AND status='queued'", pid)) { const { dead } = depsState(t); if (dead) { run("UPDATE tasks SET status='blocked', error=? WHERE id=?", `dependency failed: ${dead.title}`, t.id); emit(pid, t.agent, 'error', `"${t.title}" blocked — dependency "${dead.title}" failed`); changed('tasks', pid); } }
    // director supervises failures (conflict / failure resolution)
    const sup = supervised.get(pid) || { failures: new Set(), idle: 0 }; supervised.set(pid, sup);
    for (const t of all("SELECT * FROM tasks WHERE project_id=? AND status='failed'", pid)) {
      if (sup.failures.has(t.id) || sup.failures.size >= 6 || t.agent === 'director' && /Resolve failure/.test(t.title)) continue; sup.failures.add(t.id);
      createTask({ pid, agent: 'director', title: `Resolve failure: ${t.title}`.slice(0, 150), created_by: 'system', description: `Task ${t.id} (${t.agent}) "${t.title}" failed.\nError: ${t.error}\nResult: ${t.result || ''}\nInspect project_status and relevant files/messages, then create the minimal corrective tasks (e.g. re-run it, assign it to another agent, or split it). Tasks that were blocked by it are listed in project_status and need new dependencies if you re-create it. If it is unrecoverable, finish with status "blocked" and explain.` });
    }
    // run ready tasks per agent
    for (const role of ROLE_IDS) {
      const fl = agentFlags(pid, role); if (fl.paused || fl.stopped) continue;
      const active = [...running.values()].filter((r) => r.pid === pid && r.role === role).length; if (active >= (setting('concurrency', {})[role] || ROLES[role].concurrency)) continue;
      const next = all("SELECT * FROM tasks WHERE project_id=? AND agent=? AND status='queued' ORDER BY created_at", pid, role).find((t) => depsState(t).ready);
      if (next) { runTask(next); }
    }
    // idle detection
    const open = get("SELECT count(*) c FROM tasks WHERE project_id=? AND status IN ('queued','running')", pid).c;
    const pr = projectRow(pid);
    if (!open && !pr.final_render_id) {
      sup.idle++;
      if (sup.idle === 4) {
        if ((sup.idleTasks || 0) < 2) { sup.idleTasks = (sup.idleTasks || 0) + 1; sup.idle = 0; createTask({ pid, agent: 'director', title: 'Pipeline is idle without a final video — diagnose', created_by: 'system', description: 'No tasks are pending and no final video exists. Use project_status to find which scenes are not QC-passed or which steps are missing, and create the tasks needed to finish the production (ending with the editor assembling the final video).' }); }
        else { run("UPDATE projects SET status='stalled', error='Production stalled: no pending tasks and no final video after supervision attempts. Check failed tasks.', updated_at=? WHERE id=?", now(), pid); emit(pid, 'system', 'error', 'Production stalled'); changed('projects', pid); }
      }
    } else sup.idle = 0;
    // A final video exists but scenes changed after it was assembled -> have the editor re-assemble; otherwise it is ready for approval.
    if (!open && pr.final_render_id && pr.status === 'running') {
      const fin = get('SELECT finished_at FROM renders WHERE id=?', pr.final_render_id);
      const stale = sceneIds(pid).some((id) => { const st = sceneStatus(pid, id); return st.status !== 'passed' || (st.render && fin && st.render.finished_at > fin.finished_at); });
      if (!stale) setProjectStatus(pid, 'awaiting_approval');
      else if ((sup.reasm || 0) < 4 && now() - (sup.reasmAt || 0) > 30000) { sup.reasm = (sup.reasm || 0) + 1; sup.reasmAt = now(); createTask({ pid, agent: 'editor', title: 'Re-assemble final video after scene changes', created_by: 'system', description: 'One or more scenes changed after the last final video was assembled. Call project_status; if every scene is passed, call assemble_final. If some scene is not passed, create a qc task for it and finish with status "blocked".' }); }
    }
  }
}

/* ------------------------- views for the UI ------------------------- */
export function agentsSnapshot(pid) {
  return ROLE_IDS.map((role) => {
    const R = ROLES[role], fl = agentFlags(pid, role);
    const tasks = all('SELECT * FROM tasks WHERE project_id=? AND agent=? ORDER BY created_at', pid, role);
    const runningT = tasks.filter((t) => t.status === 'running'), queued = tasks.filter((t) => t.status === 'queued'), done = tasks.filter((t) => t.status === 'done'), failed = tasks.filter((t) => ['failed', 'blocked'].includes(t.status));
    const act = getActivity(pid, role);
    let status = 'idle';
    if (fl.stopped) status = 'stopped'; else if (fl.paused) status = 'paused'; else if (runningT.length) status = 'working'; else if (queued.length) status = 'waiting'; else if (failed.length && !done.length) status = 'error'; else if (done.length && !queued.length) status = 'done';
    const prog = runningT.length ? runningT.reduce((a, t) => a + t.progress, 0) / runningT.length : tasks.length ? done.length / tasks.length : 0;
    const lastFiles = all("SELECT path,version,ts FROM file_versions WHERE project_id=? AND agent=? ORDER BY ts DESC LIMIT 8", pid, role);
    return { role, name: R.name, color: R.color, icon: R.icon, model: setting('models', {})[role] || R.model, status, progress: prog, current: runningT[0] ? runningT[0].title : null, currentTaskId: runningT[0] && runningT[0].id, activity: act && act.text, activityTs: act && act.ts, counts: { done: done.length, queued: queued.length, running: runningT.length, failed: failed.length, total: tasks.length }, upcoming: queued.slice(0, 4).map((t) => ({ id: t.id, title: t.title })), files: lastFiles, write: R.write, tools: R.tools, duty: R.duty };
  });
}
