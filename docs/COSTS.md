# Costs

## Now
| Item | Cost | Notes |
|---|---|---|
| GitHub Pages (the app) | $0 | |
| ESPN public feed | $0 | Unofficial; see LICENSES.md |
| STAT-API Pro | your existing plan | 10,000,000 records/month, resets Jan 1 UTC. 5,229,189 left after testing. |
| Cloudflare Workers + KV (server) | $0 planned | Not deployed yet |

## Record budget (STAT-API)
- Only two things spend records: a contest download (1 per lineup) and a user's lineups (1 per lineup of theirs). Everything else is free.
- Server defaults: 150,000 records/day, 60,000 per download, keep 10% of the monthly allowance in reserve, hard stop at the reserve.
- What that buys: a 5,000-entry contest is 5,000 records per snapshot; a 50,000-entry contest is 50,000. With one snapshot per game window, a typical family day of 2–3 mid-size contests is 10,000–40,000 records. Shared: if several people track the same contest, it's downloaded once.

## Cloudflare free tier (from Cloudflare's published limits as of 2025; **re-check before deploying**: cloudflare.com isn't reachable from this session)
| Limit | Free | Sweatboard's expected use |
|---|---|---|
| Worker requests | 100,000/day | a few thousand/day for a family |
| Worker CPU per request | 10 ms | Risk: gzip of a large contest file may exceed this. If so, Workers Paid ($5/month, 30 s CPU) is the fix and needs your approval. |
| KV reads | 100,000/day | low |
| KV writes | 1,000/day | kept low on purpose (writes only on spend/errors/every 10 min) |
| KV storage | 1 GB, 25 MB per value | contests stored gzip; a 100k-entry contest is ~2 MB compressed |

## Projection
| Setup | Monthly |
|---|---|
| Family use, free Cloudflare | $0 + STAT-API |
| If the 10 ms CPU limit bites | $5 (Workers Paid) + STAT-API |
| Public app with many users | needs a STAT-API commercial agreement first; Workers Paid likely |

Your stated ceiling is $50/month for sports data. Nothing has been purchased.
