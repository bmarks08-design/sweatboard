/* Sweatboard server (Cloudflare Worker). STAT-API allows commercial use under $100k a year (see docs/LICENSES.md).

   What it does
   - Holds the STAT-API key (a Worker secret). The key never reaches the phone, the page or the repository.
   - Downloads each contest field once and shares it with every Sweatboard user (cached in KV, gzip).
   - Only spends records when DraftKings has a newer file: a free standings check compares the snapshot time first.
   - Guards the record allowance: daily limit, per-download limit, a reserve (10% by default) and a hard stop.
   - Optional shared pass-through for ESPN's scoreboard (off by default, see LICENSES.md).

   Bindings (wrangler.toml): KV namespace SB. Secrets: STAT_API_KEY, ADMIN_TOKEN, optional ACCESS_CODE.
   Variables: see DEFAULTS below; every one can be overridden in wrangler.toml [vars]. */

const DEFAULTS = {
  STAT_API_BASE: 'https://api.stat-api.com/api/v1',
  RESERVE_PCT: '10',            // never go below this share of the monthly allowance
  DAILY_LIMIT: '150000',        // records per UTC day
  MAX_DOWNLOAD: '60000',        // largest single contest download allowed (records = lineups)
  SUBREQ_MAX: '45',            // outside calls per request (Cloudflare free plan: 50; paid: 1000)
  FIND_MAX_CONTESTS: '400',     // most contests checked per "find my contests" search (a miss is free)
  REFRESH_MIN_SEC: '240',       // never re-check one contest's snapshot more often than this
  RATE_PER_MIN: '60',           // requests per minute per client IP
  ALLOWED_ORIGINS: 'https://bmarks08-design.github.io,http://localhost:8080',
  ESPN_PROXY: 'off',
};
const LEAGUE = { nfl: 1, nba: 2, nhl: 4 }; // verified ids. mlb, cfb, cbb: not verified yet, so not offered.
const OPERATOR = { dk: 'draftkings', fd: 'fanduel' };

const cfg = (env, k) => (env && env[k] != null && env[k] !== '' ? String(env[k]) : DEFAULTS[k]);
const today = () => new Date().toISOString().slice(0, 10);
const etDate = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(d);

/* ---------- small helpers ---------- */
function cors(req, env) {
  const o = req.headers.get('origin') || '';
  const ok = cfg(env, 'ALLOWED_ORIGINS').split(',').map(s => s.trim()).includes(o);
  return ok ? { 'access-control-allow-origin': o, 'vary': 'origin', 'access-control-expose-headers': 'etag' } : {};
}
function json(body, status, req, env, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors(req, env), ...extra } });
}
async function gz(str) { return new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); }
async function gunzip(buf) { return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }

const hits = new Map(); // per isolate, good enough for a family app
function rateLimited(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || 'local', m = Math.floor(Date.now() / 60000), k = ip + ':' + m;
  const n = (hits.get(k) || 0) + 1; hits.set(k, n);
  if (hits.size > 5000) for (const key of hits.keys()) if (!key.endsWith(':' + m)) hits.delete(key);
  return n > +cfg(env, 'RATE_PER_MIN');
}

/* ---------- usage accounting (KV) ---------- */
async function getDay(env) { return (await env.SB.get('d:' + today(), 'json')) || { records: 0, calls: 0, cacheHits: 0, errors: 0, byEndpoint: {}, byUser: {}, ms: 0 }; }
async function saveDay(env, d) { await env.SB.put('d:' + today(), JSON.stringify(d), { expirationTtl: 86400 * 40 }); }
async function getQuota(env) { return (await env.SB.get('quota', 'json')) || null; }

/* Usage for one incoming request is tallied in memory and written once at the end (parallel lookups can't overwrite
   each other's counts). Records spent come from the X-Quota-Used header, which only ever goes up. */
function newAcct(q) { return { q, used0: q ? q.used : null, maxUsed: q ? q.used : null, sub: 0, calls: 0, records: 0, cacheHits: 0, errors: 0, ms: 0, byEndpoint: {}, byUser: {}, quota: null }; }
/* KV's free tier allows about 1,000 writes a day, so routine counters wait in memory and are written only when
   records were spent, something failed, or 10 minutes have passed. */
const PEND = newAcct(null); let lastFlush = 0;
async function flush(env, a, force) {
  if (a) {
    for (const k of ['calls', 'records', 'cacheHits', 'errors', 'ms']) PEND[k] += a[k];
    for (const [k, v] of Object.entries(a.byEndpoint)) { const e = PEND.byEndpoint[k] || (PEND.byEndpoint[k] = { calls: 0, records: 0 }); e.calls += v.calls; e.records += v.records; }
    for (const [k, v] of Object.entries(a.byUser)) PEND.byUser[k] = (PEND.byUser[k] || 0) + v;
    if (a.quota && (!PEND.quota || a.quota.used >= PEND.quota.used)) PEND.quota = a.quota;
  }
  if (!(force || PEND.records > 0 || PEND.errors > 0 || Date.now() - lastFlush > 600000)) return;
  if (!PEND.calls && !PEND.cacheHits && !PEND.errors) return;
  const d = await getDay(env);
  for (const k of ['calls', 'records', 'cacheHits', 'errors', 'ms']) { d[k] = (d[k] || 0) + PEND[k]; PEND[k] = 0; }
  for (const [k, v] of Object.entries(PEND.byEndpoint)) { const e = d.byEndpoint[k] || (d.byEndpoint[k] = { calls: 0, records: 0 }); e.calls += v.calls; e.records += v.records; }
  for (const [k, v] of Object.entries(PEND.byUser)) d.byUser[k] = (d.byUser[k] || 0) + v;
  PEND.byEndpoint = {}; PEND.byUser = {};
  await saveDay(env, d);
  if (PEND.quota) { await env.SB.put('quota', JSON.stringify(PEND.quota)); PEND.quota = null; }
  lastFlush = Date.now();
}
/* The only place that calls STAT-API. Calls are spaced PACE_MS apart (about 9 a second): 10 a second sustained was fine in testing, 16 was not. */
const PACE_MS = 110; let nextSlot = 0;
async function stat(env, a, path, { endpoint, user, maxRecords = 0 } = {}) {
  if (maxRecords > 0) {
    const day = await getDay(env);
    const reason = budgetCheck(env, day.records + a.records, a.quota || a.q, maxRecords);
    if (reason) { const e = new Error(reason); e.status = 429; e.code = 'budget'; throw e; }
  }
  const t0 = Date.now();
  let r;
  // Short bursts of ~30 a second pass, but the sustained limit is between 10 and 16 a second (measured Dec 11, 2026). Past it: 429 + Retry-After.
  for (let attempt = 0; ; attempt++) {
    const wait = nextSlot - Date.now(); nextSlot = Math.max(Date.now(), nextSlot) + PACE_MS; if (wait > 0) await new Promise(res => setTimeout(res, wait));
    try {
      if (++a.sub > +cfg(env, 'SUBREQ_MAX')) { const e = new Error('Too many calls in one request.'); e.code = 'more'; throw e; }
      r = await fetch(cfg(env, 'STAT_API_BASE') + path, { headers: { authorization: 'Bearer ' + env.STAT_API_KEY, accept: 'application/json' } });
    } catch (err) { if (err.code === 'more') throw err; if (attempt < 1) continue; a.errors++; const e = new Error('STAT-API unreachable'); e.status = 502; throw e; }
    if (r.status !== 429 || attempt >= 2) break;
    a.byEndpoint.rate_limited = a.byEndpoint.rate_limited || { calls: 0, records: 0 }; a.byEndpoint.rate_limited.calls++;
    await new Promise(res => setTimeout(res, Math.min(3, +r.headers.get('retry-after') || 1) * 1000));
  }
  const used = +r.headers.get('x-quota-used'), rem = +r.headers.get('x-quota-remaining'), lim = +r.headers.get('x-quota-limit');
  let spent = 0;
  if (Number.isFinite(used) && used > 0) {
    if (a.maxUsed != null && used > a.maxUsed) spent = used - a.maxUsed;
    if (a.maxUsed == null || used > a.maxUsed) a.maxUsed = used;
    if (!a.quota || used >= a.quota.used) a.quota = { used, remaining: rem, limit: lim, at: Date.now() };
  }
  a.calls++; a.records += spent; a.ms += Date.now() - t0;
  const ep = a.byEndpoint[endpoint] || (a.byEndpoint[endpoint] = { calls: 0, records: 0 }); ep.calls++; ep.records += spent;
  if (user) a.byUser[user] = (a.byUser[user] || 0) + spent;
  if (!r.ok && r.status !== 404 && r.status !== 202) a.errors++;
  return r;
}
function budgetCheck(env, dayRecords, q, cost) {
  if (cost > +cfg(env, 'MAX_DOWNLOAD')) return `This contest is too big to download automatically (${cost.toLocaleString()} lineups).`;
  if (dayRecords + cost > +cfg(env, 'DAILY_LIMIT')) return 'Automatic imports are paused for the rest of today.';
  if (!q) return null; // first call of the month: the answer's headers will fill this in
  const floor = q.limit * (+cfg(env, 'RESERVE_PCT') / 100);
  if (q.remaining - cost < floor) return 'Automatic imports are paused until the monthly allowance resets.';
  return null;
}

/* ---------- cached free reads ---------- */
async function cachedJSON(env, a, key, ttl, path, endpoint) {
  const c = await env.SB.get('c:' + key, 'json');
  if (c && Date.now() - c.at < ttl * 1000) { a.cacheHits++; return c.v; }
  const r = await stat(env, a, path, { endpoint });
  const v = r.status === 200 ? await r.json() : { status: r.status };
  await env.SB.put('c:' + key, JSON.stringify({ at: Date.now(), v }), { expirationTtl: Math.max(60, ttl * 4) });
  return v;
}

/* ---------- find my contests ---------- */
const MISS = new Map(); // "not in this contest" answers, kept in memory only
async function find(req, env, url, a) {
  const sport = url.searchParams.get('sport') || 'nfl', site = url.searchParams.get('site') || 'dk';
  const user = (url.searchParams.get('user') || '').trim();
  if (!/^[\w.\- ]{2,40}$/.test(user)) return json({ message: 'Type your username.' }, 400, req, env);
  if (!LEAGUE[sport]) return json({ contests: [], message: 'Automatic import isn\'t available for this sport yet.' }, 200, req, env);
  const op = OPERATOR[site], withFinal = url.searchParams.get('final') === '1';
  const dates = [etDate(), etDate(new Date(Date.now() - 864e5))];
  const slates = [];
  for (const d of dates) {
    const v = await cachedJSON(env, a, `sl:${op}:${d}`, 120, `/dfs/slates?operator=${op}&date=${d}`, 'slates');
    for (const s of v.slates || []) if (s.league_id === LEAGUE[sport] && s.state !== 'Prelock') slates.push(s);
  }
  let cands = [];
  for (const s of slates) {
    const v = await cachedJSON(env, a, `ct:${s.id}`, 120, `/dfs/contests?slate_id=${s.id}&limit=5000`, 'contests');
    for (const c of v.contests || []) if (c.lineups_status === 'live' || (withFinal && (c.complete_file || c.lineups_status === 'available'))) cands.push(c);
  }
  // Live snapshots first (contests in progress), then finished ones; smaller contests first within each group.
  const rank = c => (c.lineups_status === 'live' ? 0 : 1);
  cands.sort((x, y) => rank(x) - rank(y) || (x.entry_count || 0) - (y.entry_count || 0));
  cands = cands.slice(0, +cfg(env, 'FIND_MAX_CONTESTS'));
  // Cloudflare's free plan allows 50 outside calls per request, so a big slate is searched in rounds: the app asks again with &from=next.
  const from = Math.max(0, Math.min(cands.length, parseInt(url.searchParams.get('from') || '0', 10) || 0));
  const total = cands.length;
  cands = cands.slice(from);
  const found = []; let budgetStop = null;
  // A user who isn't in a contest gets 404, which costs nothing. A hit costs 1 record per lineup of theirs (a handful).
  let i = 0, stopAt = cands.length;
  const worker = async () => {
    while (i < stopAt) {
      const idx = i++, c = cands[idx];
      const mk = `u:${user.toLowerCase()}:${c.id}`, mm = MISS.get(mk);
      let mine = mm && Date.now() - mm < (c.lineups_status === 'live' ? 3600e3 : 86400e3) ? 0 : null;
      if (mine == null) { const memo = await env.SB.get(mk, 'json'); if (memo) mine = memo.mine; }
      if (mine == null) {
        let r;
        try { r = await stat(env, a, `/dfs/contests/${c.id}/users/${encodeURIComponent(user)}/lineups`, { endpoint: 'user_lineups', user, maxRecords: c.max_entries_per_user || 150 }); }
        catch (e) { if (e.code === 'more') { stopAt = Math.min(stopAt, idx); break; } if (e.code === 'budget') { stopAt = Math.min(stopAt, idx); budgetStop = e.message; break; } throw e; }
        if (r.status === 200) { const j = await r.json(); mine = (j.lineups || []).length || 1; } else mine = 0;
        if (mine > 0) await env.SB.put(mk, JSON.stringify({ mine }), { expirationTtl: 86400 * 3 }); else MISS.set(mk, Date.now());
      }
      if (mine > 0) found.push({ id: c.id, name: c.name, entries: c.entry_count, fee: c.entry_fee / 100, mine, available: true, final: !!c.complete_file, live: c.lineups_status === 'live' });
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  found.sort((x, y) => (y.live ? 1 : 0) - (x.live ? 1 : 0));
  const done = from + stopAt;
  return json({ contests: found, checked: done, total, next: done < total && !budgetStop ? done : null, message: budgetStop || undefined }, 200, req, env);
}

/* ---------- one contest's whole field, downloaded once and shared ---------- */
const inflight = new Map(), CHECKED = new Map(); // snapshot check times live in memory: a cold start just re-checks (free)
async function field(req, env, id, url, a) {
  if (!/^\d{5,12}$/.test(id)) return json({ message: 'Unknown contest.' }, 400, req, env);
  const meta = await env.SB.get('f:' + id + ':meta', 'json');
  // Don't re-check a snapshot more often than REFRESH_MIN_SEC, and never after the file is complete.
  const checked = Math.max(meta ? meta.checked : 0, CHECKED.get(id) || 0);
  if (meta && (meta.complete || Date.now() - checked < +cfg(env, 'REFRESH_MIN_SEC') * 1000)) return serveField(req, env, id, meta, false, a);
  const p = inflight.get(id) || (async () => {
    try {
      const st = await stat(env, a, `/dfs/contests/${id}/standings?limit=1`, { endpoint: 'standings' });
      if (st.status === 202) return { waiting: true };
      if (st.status !== 200) return { error: st.status };
      const c = (await st.json()).contest || {};
      const version = [c.live && c.live.read_at, c.stored_lineups, c.is_sampled].join('|');
      const complete = !c.live && c.has_lineups;
      CHECKED.set(id, Date.now());
      if (meta && meta.version === version) { if (complete && !meta.complete) { meta.complete = true; await env.SB.put('f:' + id + ':meta', JSON.stringify(meta)); } return meta; }
      const cost = c.stored_lineups || c.total_entries || 0;
      const r = await stat(env, a, `/dfs/contests/${id}/download?format=json`, { endpoint: 'download', user: url.searchParams.get('u') || '', maxRecords: cost });
      if (r.status !== 200) return { error: r.status };
      const text = await r.text();
      const m = { version, complete, checked: Date.now(), at: Date.now(), bytes: text.length, lineups: cost };
      await env.SB.put('f:' + id, await gz(text));
      await env.SB.put('f:' + id + ':meta', JSON.stringify(m));
      return m;
    } finally { inflight.delete(id); }
  })();
  inflight.set(id, p);
  let m;
  try { m = await p; } catch (e) { return json({ message: e.message, code: e.code || 'error' }, e.status || 500, req, env); }
  if (m.waiting) return json({ message: 'DraftKings hasn\'t released this contest\'s lineups yet.' }, 404, req, env);
  if (m.error) return meta ? serveField(req, env, id, meta, true, a) : json({ message: 'That contest isn\'t available right now.' }, 502, req, env);
  return serveField(req, env, id, m, false, a);
}
async function serveField(req, env, id, meta, stale, a) {
  const etag = '"' + meta.version + '"';
  if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: cors(req, env) });
  const buf = await env.SB.get('f:' + id, 'arrayBuffer');
  if (!buf) return json({ message: 'That contest isn\'t available right now.' }, 502, req, env);
  a.cacheHits++;
  return new Response(buf, { headers: { 'content-type': 'application/json', 'content-encoding': 'gzip', etag, 'x-sb-stale': stale ? '1' : '0', 'cache-control': 'no-store', ...cors(req, env) }, encodeBody: 'manual' });
}

/* ---------- admin ---------- */
async function admin(req, env) {
  await flush(env, null, true);
  const q = await getQuota(env), days = [];
  for (let i = 0; i < 7; i++) { const k = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10); const v = await env.SB.get('d:' + k, 'json'); if (v) days.push({ day: k, ...v }); }
  const td = days[0] || {};
  return json({
    quota: q, reserve_pct: +cfg(env, 'RESERVE_PCT'), daily_limit: +cfg(env, 'DAILY_LIMIT'), max_download: +cfg(env, 'MAX_DOWNLOAD'),
    hard_stop_at: q ? Math.round(q.limit * (+cfg(env, 'RESERVE_PCT') / 100)) : null,
    today: td, avg_latency_ms: td.calls ? Math.round(td.ms / td.calls) : null,
    cache_hit_rate: td.calls || td.cacheHits ? +(td.cacheHits / ((td.calls || 0) + (td.cacheHits || 0))).toFixed(3) : null,
    last7: days.map(d => ({ day: d.day, records: d.records, calls: d.calls, errors: d.errors })),
    providers: { statapi: q ? 'ok' : 'unknown', espn_proxy: cfg(env, 'ESPN_PROXY') },
  }, 200, req, env);
}

/* ---------- optional ESPN pass-through, shared 15 s cache ---------- */
async function espn(req, env, url, ctx) {
  if (cfg(env, 'ESPN_PROXY') !== 'on') return json({ message: 'Not enabled.' }, 404, req, env);
  const target = 'https://site.api.espn.com' + url.pathname + url.search;
  const cache = caches.default, key = new Request(target);
  let r = await cache.match(key);
  if (!r) {
    r = await fetch(target, { cf: { cacheTtl: 15 } });
    r = new Response(r.body, r); r.headers.set('cache-control', 'public, max-age=15');
    ctx && ctx.waitUntil(cache.put(key, r.clone()));
  }
  const out = new Response(r.body, r); for (const [k, v] of Object.entries(cors(req, env))) out.headers.set(k, v);
  return out;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors(req, env), 'access-control-allow-methods': 'GET', 'access-control-allow-headers': 'if-none-match,x-sb-code', 'access-control-max-age': '86400' } });
    if (req.method !== 'GET') return json({ message: 'Not found.' }, 404, req, env);
    if (rateLimited(req, env)) return json({ message: 'Too many requests. Try again in a minute.' }, 429, req, env);
    if (url.pathname === '/v1/admin') {
      if (!env.ADMIN_TOKEN || req.headers.get('authorization') !== 'Bearer ' + env.ADMIN_TOKEN) return json({ message: 'Not found.' }, 404, req, env);
      return admin(req, env);
    }
    if (env.ACCESS_CODE && (url.searchParams.get('code') || req.headers.get('x-sb-code')) !== env.ACCESS_CODE) return json({ message: 'This server is private.' }, 403, req, env);
    const a = newAcct(await getQuota(env));
    try {
      if (url.pathname === '/v1/health') return json({ ok: true, quota_known: !!a.q }, 200, req, env);
      if (url.pathname === '/v1/find') return await find(req, env, url, a);
      const m = /^\/v1\/contest\/(\d+)\/field$/.exec(url.pathname);
      if (m) return await field(req, env, m[1], url, a);
      if (url.pathname.startsWith('/apis/site/v2/sports/')) return await espn(req, env, url, ctx);
    } catch (e) {
      return json({ message: e.status === 429 ? e.message : 'Something went wrong on the server.', code: e.code || 'error' }, e.status || 500, req, env);
    } finally {
      const p = flush(env, a); ctx && ctx.waitUntil ? ctx.waitUntil(p) : await p;
    }
    return json({ message: 'Not found.' }, 404, req, env);
  },
};
