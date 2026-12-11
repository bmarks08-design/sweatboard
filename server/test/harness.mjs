// Local test of the Worker: in-memory KV, real STAT-API for free endpoints, contest downloads served from a local file
// (so the test never spends records). Run: NODE_USE_ENV_PROXY=1 node server/test/harness.mjs <download.json> <username> <contestId>
import worker from '../worker.js';
import fs from 'node:fs';
const [dlFile, USER, CID] = process.argv.slice(2);
const store = new Map();const pend=[];const ctxw={waitUntil(p){pend.push(p)}};
const KV = {
  async get(k, type) { const v = store.get(k); if (v == null) return null; if (type === 'json') return JSON.parse(v); if (type === 'arrayBuffer') return v; return v; },
  async put(k, v) { store.set(k, v); },
};
const realFetch = globalThis.fetch; let downloads = 0, upstream = 0;
globalThis.fetch = async (url, opt) => {
  upstream++;
  if (/\/download\?/.test(url)) { // never spend records in tests
    downloads++;
    const q = JSON.parse(store.get('quota') || '{"used":0,"remaining":9e6,"limit":1e7}');
    return new Response(fs.readFileSync(dlFile, 'utf8'), { headers: { 'x-quota-used': String(q.used + 5112), 'x-quota-remaining': String(q.remaining - 5112), 'x-quota-limit': String(q.limit) } });
  }
  return realFetch(url, opt);
};
const env = { SB: KV, STAT_API_KEY: 'injected-by-proxy', ADMIN_TOKEN: 't0k', ALLOWED_ORIGINS: 'http://localhost:8080' };
const call = async (path, h = {}, e = env) => { const r = await worker.fetch(new Request('https://sb.test' + path, { headers: { origin: 'http://localhost:8080', ...h } }), e, ctxw);await Promise.all(pend.splice(0));
  let body = null; if (r.status !== 304) { if (r.headers.get('content-encoding') === 'gzip') body = JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text()); else body = await r.json(); }
  return { status: r.status, body, h: r.headers }; };
const log = (...a) => console.log(...a);
let r = await call('/v1/health'); log('health', r.status, r.body, 'cors', r.h.get('access-control-allow-origin'));
r = await call('/v1/find?sport=nba&site=dk&user=' + USER); log('find nba (no live contests expected yet):', r.status, JSON.stringify(r.body).slice(0, 200));
r = await call('/v1/find?sport=mlb&site=dk&user=' + USER); log('find mlb (not offered):', r.status, r.body.message);
r = await call('/v1/find?sport=nfl&site=dk&user=' + USER); log('find nfl:', r.status, 'checked', r.body.checked, 'found', JSON.stringify(r.body.contests).slice(0, 300));
const q1 = JSON.parse(store.get('quota')); log('quota after find', q1);
r = await call(`/v1/contest/${CID}/field`); log('field #1:', r.status, 'lineups', r.body && r.body.lineups && r.body.lineups.length, 'downloads', downloads);
const etag = r.h.get('etag');
r = await call(`/v1/contest/${CID}/field`); log('field #2 (should be cache, no new download):', r.status, 'downloads', downloads);
r = await call(`/v1/contest/${CID}/field`, { 'if-none-match': etag }); log('field #3 with etag:', r.status);
store.set('f:' + CID + ':meta', JSON.stringify({ ...JSON.parse(store.get('f:' + CID + ':meta')), checked: 0 }));globalThis.__noop=1;
r = await call(`/v1/contest/${CID}/field`); log('field #4 after refresh window, same snapshot (free check only):', r.status, 'downloads', downloads);
store.delete('f:' + CID + ':meta'); store.delete('f:' + CID);
r = await call(`/v1/contest/${CID}/field`, {}, { ...env, DAILY_LIMIT: '100' }); log('field with daily limit 100:', r.status, r.body.message, 'downloads', downloads);
r = await call(`/v1/contest/${CID}/field`, {}, { ...env, RESERVE_PCT: '60' }); log('field when the download would cross the reserve (reserve set to 60% for the test):', r.status, r.body.message, 'downloads', downloads);
r = await call(`/v1/contest/${CID}/field`, {}, { ...env, MAX_DOWNLOAD: '1000' }); log('field bigger than the per-download limit:', r.status, r.body.message);
r = await call('/v1/admin'); log('admin without token:', r.status);
r = await call('/v1/admin', { authorization: 'Bearer t0k' }); log('admin:', r.status, JSON.stringify(r.body).slice(0, 600));
r = await call('/v1/find?sport=nfl&site=dk&user=x', {}, { ...env, ACCESS_CODE: 'fam' }); log('access code missing:', r.status);
let lim = 0; for (let i = 0; i < 70; i++) { const x = await call('/v1/health'); if (x.status === 429) lim++; } log('rate limited responses out of 70:', lim);
log('upstream calls', upstream);
