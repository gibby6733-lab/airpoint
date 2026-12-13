import { all, get, run, now, uid, J } from './db.mjs';
import { emit, changed } from './events.mjs';
import { inspect } from './qc.mjs';
import { resolveScene, projectSettings, projectRow } from './scene.mjs';
import { skillConfig } from './skills.mjs';

export function runQC(pid, sceneId, by = 'qc') {
  const rs = resolveScene(pid, sceneId);
  if (!rs.scene) throw new Error(`Scene "${sceneId}" does not exist.`);
  if (rs.missing.length) throw new Error(`Scene "${sceneId}" is missing inputs: ${rs.missing.join(', ')}`);
  const render = get("SELECT * FROM renders WHERE project_id=? AND scene_id=? AND spec_hash=? AND status='done' AND kind='scene' ORDER BY created_at DESC LIMIT 1", pid, sceneId, rs.hash);
  if (!render) throw new Error(`No finished render of the CURRENT version of "${sceneId}". Call render_scene first (it changed since the last render, or was never rendered).`);
  const proj = projectRow(pid); const settings = { ...projectSettings(pid), cfg: skillConfig(proj.skill_ids) };
  const res = inspect({ scene: rs.scene, sheets: rs.sheets, settings, analysis: J(render.analysis, null) });
  const round = (get('SELECT max(round) AS r FROM qc_reports WHERE project_id=? AND scene_id=?', pid, sceneId).r || 0) + 1;
  const id = uid('qc');
  run('INSERT INTO qc_reports(id,project_id,scene_id,render_id,spec_hash,status,issues,checks,round,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)', id, pid, sceneId, render.id, rs.hash, res.passed ? 'pass' : 'fail', JSON.stringify({ issues: res.issues, stats: res.stats }), JSON.stringify(res.checks), round, now());
  emit(pid, by, 'qc', `QC round ${round} on ${sceneId}: ${res.passed ? 'PASS' : 'FAIL (' + res.issues.filter((i) => i.severity === 'error').length + ' errors)'}`, { qc: id, scene: sceneId });
  changed('qc', pid);
  return { id, round, passed: res.passed, issues: res.issues, checks: res.checks, stats: res.stats };
}
