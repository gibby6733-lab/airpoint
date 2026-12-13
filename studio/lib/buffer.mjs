// Buffer integration: queue a project's exported MP4 as a Buffer post.
// Token is read from the server environment only (BUFFER_ACCESS_TOKEN). Buffer downloads the video
// itself, so the studio must be reachable from the internet at STUDIO_PUBLIC_URL.
// NOTE: written against Buffer's GraphQL API and NOT verified against the live service from the build sandbox.
import { run, all, uid, now } from './db.mjs';
const API = process.env.BUFFER_API_URL || 'https://api.buffer.com';
export const bufferEnv = () => ({ token: !!process.env.BUFFER_ACCESS_TOKEN, publicUrl: (process.env.STUDIO_PUBLIC_URL || '').replace(/\/$/, '') });
run('CREATE TABLE IF NOT EXISTS buffer_posts(id TEXT PRIMARY KEY, project_id TEXT, channel_id TEXT, channel TEXT, text TEXT, video_url TEXT, buffer_post_id TEXT, status TEXT, error TEXT, created_at INT)');

async function gql(query, variables) {
  const e = bufferEnv();
  if (!e.token) throw new Error('Buffer is not configured: set BUFFER_ACCESS_TOKEN in the studio server environment and restart.');
  let r;
  try { r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.BUFFER_ACCESS_TOKEN }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(20000) }); }
  catch (err) { throw new Error('Could not reach Buffer (' + API + '): ' + err.message); }
  const txt = await r.text(); let j; try { j = JSON.parse(txt); } catch { throw new Error('Buffer returned a non-JSON response (HTTP ' + r.status + ').'); }
  if (!r.ok || j.errors) throw new Error('Buffer API error: ' + ((j.errors && j.errors.map((x) => x.message).join('; ')) || 'HTTP ' + r.status));
  return j.data;
}

export async function bufferStatus() {
  const env = bufferEnv(); const out = { tokenSet: env.token, publicUrlSet: !!env.publicUrl, channels: [], error: null };
  if (!env.token) { out.error = 'BUFFER_ACCESS_TOKEN is not set.'; return out; }
  try {
    const a = await gql('query { account { organizations { id name } } }');
    for (const o of a.account.organizations || []) {
      const c = await gql('query($o: OrganizationId!){ channels(input:{organizationId:$o}){ id name service } }', { o: o.id });
      for (const ch of c.channels || []) out.channels.push({ ...ch, organization: o.name });
    }
  } catch (e) { out.error = e.message; }
  return out;
}

export async function sendToBuffer({ projectId, channelId, channelName, text, mp4 }) {
  const env = bufferEnv();
  if (!env.publicUrl) throw new Error('STUDIO_PUBLIC_URL is not set. Buffer downloads the video from a public URL, so the studio must be reachable from the internet (e.g. https://studio.example.com).');
  if (!channelId) throw new Error('Choose a Buffer channel.');
  const url = `${env.publicUrl}/media/${projectId}/exports/${encodeURIComponent(mp4)}`;
  const id = uid('bp'); const t = now();
  run('INSERT INTO buffer_posts(id,project_id,channel_id,channel,text,video_url,status,created_at) VALUES(?,?,?,?,?,?,?,?)', id, projectId, channelId, channelName || '', text || '', url, 'sending', t);
  try {
    const d = await gql('mutation($i: CreatePostInput!){ createPost(input:$i){ ... on PostActionSuccess { post { id } } ... on MutationError { message } } }',
      { i: { text: text || '', channelId, schedulingType: 'automatic', mode: 'addToQueue', assets: { videos: [{ url }] } } });
    const res = d.createPost || {};
    if (res.message) throw new Error('Buffer rejected the post: ' + res.message);
    run("UPDATE buffer_posts SET status='queued', buffer_post_id=? WHERE id=?", (res.post && res.post.id) || null, id);
    return { ok: true, id, bufferPostId: res.post && res.post.id };
  } catch (e) { run("UPDATE buffer_posts SET status='failed', error=? WHERE id=?", e.message, id); throw e; }
}
export const bufferPosts = (pid) => all('SELECT * FROM buffer_posts WHERE project_id=? ORDER BY created_at DESC', pid);
