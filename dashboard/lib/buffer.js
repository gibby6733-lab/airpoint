// Buffer integration via Buffer's GraphQL API (Bearer API key). No AI involved.
// STATUS: UNVERIFIED. developers.buffer.com could not be reached from the build environment, so the exact
// GraphQL field names below follow the shapes Buffer's own MCP connector returns (posts → edges/node, metrics[{type,value}]).
// "Test connection" and every call surface Buffer's raw error text. Nothing here fakes data on failure.
const { getSetting } = require('./db');

async function gql(query, variables) {
  const token = getSetting('buffer_token'); if (!token) throw new Error('Buffer API key not set (Settings → Buffer).');
  const url = getSetting('buffer_endpoint', 'https://api.buffer.com');
  const r = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(30000) });
  const text = await r.text(); let j; try { j = JSON.parse(text); } catch { throw new Error(`Buffer returned non-JSON (HTTP ${r.status}): ${text.slice(0, 200)}`); }
  if (!r.ok || j.errors) throw new Error(`Buffer ${r.status}: ${(j.errors || []).map(e => e.message).join('; ') || text.slice(0, 200)}`);
  return j.data;
}
async function testConnection() { const d = await gql('{ __typename }'); return { ok: true, reached: getSetting('buffer_endpoint', 'https://api.buffer.com'), typename: d.__typename }; }

const POSTS_Q = `query($org: OrganizationId!, $after: String){ posts(input:{organizationId:$org, filter:{status:[sent,scheduled]}}, first:50, after:$after){
  edges{ node{ id status text dueAt sentAt channelId channelService assets{ ... on VideoAsset{ source thumbnail } } metrics{ type value } } }
  pageInfo{ hasNextPage endCursor } } }`;
async function fetchPosts() {
  const org = getSetting('buffer_org_id'); if (!org) throw new Error('Buffer organization ID not set (Settings → Buffer).');
  const channel = getSetting('buffer_youtube_channel_id');
  const out = []; let after = null;
  for (let i = 0; i < 20; i++) {
    const d = await gql(POSTS_Q, { org, after });
    for (const e of d.posts.edges) out.push(e.node);
    if (!d.posts.pageInfo.hasNextPage) break; after = d.posts.pageInfo.endCursor;
  }
  return out.filter(p => p.channelService === 'youtube' && (!channel || p.channelId === channel));
}
const CREATE_M = `mutation($input: CreatePostInput!){ createPost(input:$input){ ... on PostActionSuccess{ post{ id status dueAt } } ... on MutationError{ message } } }`;
async function createPost(input) { return (await gql(CREATE_M, { input })).createPost; }
module.exports = { testConnection, fetchPosts, createPost };
