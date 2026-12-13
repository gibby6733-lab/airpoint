// Pluggable model providers. Agents never call a provider directly; they go through complete().
import { spawn, spawnSync } from 'node:child_process';
import os from 'node:os';
import { setting } from './db.mjs';

const ALIASES = { haiku: 'claude-haiku-5-5', sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' };
let cliChecked = null;
function cliAvailable() {
  if (cliChecked == null) { const r = spawnSync('claude', ['--version'], { encoding: 'utf8' }); cliChecked = r.status === 0 ? (r.stdout || '').trim() : false; }
  return cliChecked;
}
export function providerStatus() {
  const pref = setting('provider', 'auto');
  const key = !!process.env.ANTHROPIC_API_KEY, cli = cliAvailable();
  const resolved = pref === 'anthropic' ? (key ? 'anthropic' : null) : pref === 'claude-cli' ? (cli ? 'claude-cli' : null) : key ? 'anthropic' : cli ? 'claude-cli' : null;
  const problem = resolved ? null : pref === 'anthropic' ? 'ANTHROPIC_API_KEY is not set in the studio server environment.' : pref === 'claude-cli' ? 'The `claude` CLI was not found on PATH (install Claude Code and log in).' : 'No model provider available: set ANTHROPIC_API_KEY, or install/log in to the `claude` CLI. Agents cannot run until one is connected.';
  return { preference: pref, resolved, anthropicKey: key, claudeCli: cli || null, problem };
}

// Simple semaphore so parallel agents don't stampede the provider.
let active = 0; const waiters = [];
async function slot() { const max = setting('max_parallel_llm', 4); if (active >= max) await new Promise((r) => waiters.push(r)); active++; }
function release() { active--; const n = waiters.shift(); if (n) n(); }

export async function complete({ system, messages, model = 'sonnet', signal, maxTokens = 8000 }) {
  const st = providerStatus();
  if (!st.resolved) throw new Error(st.problem);
  await slot();
  try { return st.resolved === 'anthropic' ? await viaApi({ system, messages, model, signal, maxTokens }) : await viaCli({ system, messages, model, signal }); }
  finally { release(); }
}

async function viaApi({ system, messages, model, signal, maxTokens }) {
  const base = (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/$/, '');
  const res = await fetch(base + '/v1/messages', {
    method: 'POST', signal,
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: ALIASES[model] || model, max_tokens: maxTokens, system, messages }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Anthropic API ${res.status}: ${(j.error && j.error.message) || res.statusText}`);
  return { text: (j.content || []).map((b) => b.text || '').join(''), usage: j.usage, cost: null, provider: 'anthropic' };
}

function viaCli({ system, messages, model, signal }) {
  const prompt = messages.map((m) => (m.role === 'user' ? '[USER]\n' : '[ASSISTANT]\n') + m.content).join('\n\n') + '\n\n[ASSISTANT]\n';
  return new Promise((resolve, reject) => {
    const args = ['-p', '--model', model, '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}', '--disable-slash-commands', '--setting-sources', '', '--system-prompt', system];
    const p = spawn('claude', args, { cwd: os.tmpdir(), stdio: ['pipe', 'pipe', 'pipe'], env: process.env });
    let out = '', err = ''; const timer = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('model call timed out after 240s')); }, 240000);
    if (signal) signal.addEventListener('abort', () => { p.kill('SIGKILL'); reject(new Error('aborted')); }, { once: true });
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d));
    p.on('error', (e) => { clearTimeout(timer); reject(new Error('could not start claude CLI: ' + e.message)); });
    p.on('close', () => {
      clearTimeout(timer);
      const line = out.trim().split('\n').filter((l) => l.startsWith('{')).pop();
      let j; try { j = JSON.parse(line); } catch { return reject(new Error('claude CLI returned unreadable output: ' + (err || out).slice(0, 300))); }
      if (j.is_error) return reject(new Error('claude CLI error: ' + String(j.result || '').slice(0, 300)));
      resolve({ text: j.result || '', usage: j.usage, cost: j.total_cost_usd, provider: 'claude-cli' });
    });
    p.stdin.end(prompt);
  });
}
