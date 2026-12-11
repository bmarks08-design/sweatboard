# Sweatboard server (private testing)

A small Cloudflare Worker that keeps the STAT-API key off the phone and shares each contest download between everyone using Sweatboard. **Keep it private until STAT-API confirms display rights** (see ../docs/LICENSES.md).

## What it serves
| Path | What | Records |
|---|---|---|
| `GET /v1/find?sport=nfl&site=dk&user=NAME` | Live contests that have `NAME` in them. Add `&final=1` to include finished ones. | 0 per miss, 1 per lineup of that user on a hit |
| `GET /v1/contest/{id}/field` | The whole field (STAT-API's file), gzip, with an ETag | 1 per lineup, **only** when DraftKings has a newer snapshot; otherwise 0 |
| `GET /v1/health` | Quick check | 0 |
| `GET /v1/admin` (header `Authorization: Bearer ADMIN_TOKEN`) | Remaining records, today's use by endpoint and user, cache hit rate, errors, latency, last 7 days | 0 |
| `GET /apis/site/v2/sports/...` | Shared ESPN pass-through with a 15 s cache. **Off** unless `ESPN_PROXY=on`. | — |

## Budget guard
Before any download it checks: the download's size against `MAX_DOWNLOAD`, today's total against `DAILY_LIMIT`, and that what's left after the download stays above `RESERVE_PCT` of the monthly allowance. It reads the real remaining balance from STAT-API's `X-Quota-Remaining` header on every call, so it never relies on an old number.

## Deploy (about 10 minutes, free)
1. Create a free account at dash.cloudflare.com.
2. On a computer with Node.js: `cd server`, then `npx wrangler login`.
3. `npx wrangler kv namespace create SB`. Paste the id into `wrangler.toml`.
4. `npx wrangler secret put STAT_API_KEY` (paste the key when asked), then `ADMIN_TOKEN`, and optionally `ACCESS_CODE`.
5. `npx wrangler deploy`. It prints an address like `https://sweatboard-server.<you>.workers.dev`.
6. In Sweatboard: Settings → Sweatboard server → that address (add `?code=YOURCODE` if you set one).

## Test locally (no records spent on downloads)
```
NODE_USE_ENV_PROXY=1 node server/test/harness.mjs <saved-download.json> <username> <contestId>
```
The harness uses an in-memory store, the real STAT-API for free calls, and a saved file in place of the paid download.
