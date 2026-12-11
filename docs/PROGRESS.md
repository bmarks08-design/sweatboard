# Progress

_Last updated: Dec 11, 2026_

## Done this round
- Restore point before changes: branch `checkpoint-v1-pre-import`.
- Full STAT-API contest investigation (download center, live download, ownership, payouts, FanDuel, rate limit, record costs). Found that STAT-API serves DraftKings' **live** contest file for some contests, matching DraftKings' CSV exactly.
- New Import sheet (contest first, lineups second), remembered usernames with automatic matching, built-in ZIP reading, STAT-API JSON/CSV support.
- Contest library on the device (IndexedDB): many contests, switcher, "All contests" view, remove, restore after restart.
- Snapshot merging by entry ID: hidden spots fill in, late swaps counted, known players never replaced by hidden ones, duplicate files detected.
- "Field % after kickoff" instead of a fake 0 for hidden players. Calculated-vs-official labels.
- Android share target and offline app shell (installable web app).
- Big contests: background parsing, shared spot objects, simulation in slices. 100k entries ready in 3.3 s on a 4×-throttled CPU.
- Private Cloudflare Worker: key as a secret, shared contest cache, free snapshot checks, budget guard (daily limit, per-download limit, 10% reserve, hard stop), rate limiting, access code, admin stats. Tested locally against the real STAT-API.

## In progress / next
1. Measure STAT-API refresh tonight (NBA/NHL) and Sunday (NFL early → late window).
2. Deploy the Worker once a Cloudflare account exists (see server/README.md).
3. Real-phone tests of the DraftKings export flow on Android and iPhone.
4. Confirm NHL, MLB and college scoring rules from DraftKings and FanDuel pages.
5. Move ranking and the simulation fully off the main thread for 250k+ contests.

## Answered Dec 11
- DraftKings' mobile site has no Export: the Import sheet now leads with the desktop site.
- STAT-API allows commercial use under $100k/year.
- Go ahead with Cloudflare.

## Server live (Dec 11)
- Sweatboard server deployed on Cloudflare's free plan, with an access code; STAT-API key added by you in the Worker's settings.
- Tested live: "Find my contests" found a test username's entry in a live NFL contest (52 live contests checked in 2 rounds); "Track" loaded the full 5,112-lineup field (46 KB compressed, 5,112 records); repeat checks served from storage (304, free).

## Waiting on you
- Paste the private server address (with code) into Sweatboard → Settings → Sweatboard server on each family phone.
