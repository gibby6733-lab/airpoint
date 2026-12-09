// The ONLY file that talks to Anthropic. It is reachable ONLY from the three manual-button routes in server.js,
// each of which requires { confirm:true } and a matching X-Manual-Click header. No timers, no background use.
const { getSetting, run } = require('./db');

async function callClaude(trigger, system, user, { maxTokens } = {}) {
  const key = getSetting('claude_api_key');
  if (!key) throw Object.assign(new Error('Claude API key not set (Settings → Claude). The rest of the dashboard works without it.'), { code: 'NO_KEY' });
  const model = getSetting('claude_model', 'claude-sonnet-5-5');
  const max = Math.min(+maxTokens || +getSetting('claude_max_tokens', '2500'), 8000);
  let ok = 0, err = null, inT = 0, outT = 0, text = '';
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: max, system, messages: [{ role: 'user', content: user }] }),
      signal: AbortSignal.timeout(120000),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j?.error?.message || `HTTP ${r.status}`);
    inT = j.usage?.input_tokens || 0; outT = j.usage?.output_tokens || 0;
    text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
    ok = 1;
  } catch (e) { err = String(e.message || e); }
  const pin = +getSetting('claude_price_in', '3'), pout = +getSetting('claude_price_out', '15'); // USD per million tokens — editable estimate
  const cost = (inT * pin + outT * pout) / 1e6;
  run('INSERT INTO claude_usage(trigger_button,model,input_tokens,output_tokens,est_cost,ok,error) VALUES(?,?,?,?,?,?,?)', trigger, model, inT, outT, cost, ok, err);
  if (!ok) throw new Error(err);
  return { text, model, inT, outT, cost };
}
module.exports = { callClaude };
