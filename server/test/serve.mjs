// Runs the Worker on http://localhost:8787 (in-memory KV; contest downloads served from a local file so tests spend no records)
// and the app on http://localhost:8080. Run: NODE_USE_ENV_PROXY=1 node server/test/serve.mjs <download.json> <appdir>
import worker from '../worker.js';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const [dl, appdir] = process.argv.slice(2);const store = new Map();
const KV = { async get(k, t) { const v = store.get(k); if (v == null) return null; return t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { store.set(k, v); } };
const rf = globalThis.fetch;globalThis.fetch = async (u, o) => /\/download\?/.test(u) ? new Response(fs.readFileSync(dl, 'utf8'), { headers: { 'x-quota-used': '1', 'x-quota-remaining': '9000000', 'x-quota-limit': '10000000' } }) : rf(u, o);
const env = { SB: KV, STAT_API_KEY: 'injected-by-proxy', ADMIN_TOKEN: 't', ALLOWED_ORIGINS: 'http://localhost:8080', ACCESS_CODE: 'fam' };
http.createServer(async (req, res) => {
  const r = await worker.fetch(new Request('http://localhost:8787' + req.url, { headers: req.headers }), env, { waitUntil() {} });
  const h = Object.fromEntries(r.headers); res.writeHead(r.status, h); res.end(Buffer.from(await r.arrayBuffer()));
}).listen(8787);
http.createServer((req, res) => { const f = path.join(appdir, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.webmanifest') ? 'application/manifest+json' : 'application/octet-stream' }); res.end(b); }); }).listen(8080);
console.log('worker :8787, app :8080');
