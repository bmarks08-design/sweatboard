# Sweatboard master plan

Sweatboard is a free mobile app for following DFS contests and props live. It is **not** an optimizer, lineup generator or projection service. The goal is: open Sweatboard → Import → identify the user → start tracking, on a phone, with the real contest field.

Status key: **Done** (code, tests and docs in place) · **Partial** · **Blocked** (external dependency, reason given) · **Not started**.

| # | Phase | Status | Notes |
|---|---|---|---|
| 1 | Existing app audit | Done | [ARCHITECTURE.md](ARCHITECTURE.md), baseline in [TEST-RESULTS.md](TEST-RESULTS.md). Restore point: branch `checkpoint-v1-pre-import` (commit 8b2b245). |
| 2 | STAT-API live contest investigation | Partial | Endpoints, costs, rate limit, live field download, hidden spots and ownership accuracy verified. **Still to measure:** refresh frequency across game windows (Fri night NBA/NHL, Sunday NFL) and `player_stats` live refresh. See [API-AUDIT.md](API-AUDIT.md). |
| 3 | Mobile import research | Partial | **Confirmed on a real phone (Dec 11):** DraftKings' mobile site has no Export Lineups to CSV. The desktop site is required, so the Import sheet now leads with it. Automatic import (no file at all) becomes the main path where STAT-API has the file. Still to test: desktop mode on Android and iPhone with the DraftKings app installed. |
| 4 | Guided import | Done (web) | New Import sheet, username memory, auto-matching, ZIP/CSV/JSON, duplicate detection, Android share target. Automatic import works against a private server. |
| 5 | Contest data and snapshots | Done | Contest library, entry-ID merge, hidden spots, late swap, partial ownership labels, timestamps. |
| 6 | Backend | Partial | Cloudflare Worker written and tested locally against the real STAT-API. **Blocked:** deployment needs the user's free Cloudflare account. |
| 7 | Scoring accuracy | Partial | Existing scoring covered by round-trip tests. **Blocked:** official NHL, MLB and college scoring rules still need to be confirmed against DK/FD pages. |
| 8 | Rooting and probabilities | Partial | Method documented. Calibration by historical replay not done yet. |
| 9 | Large contests | Done (web) | 100k-entry import 3.3 s on a 4×-throttled CPU; background parsing; simulation runs in slices. |
| 10 | Multiple contests | Done (web) | Contest switcher, "All contests" view, removal, restore after restart. |
| 11 | Props | Done earlier | Unchanged this phase. Push/void handling to review. |
| 12 | UI review | Partial | Import flow redone; usability testing with real users not done. |
| 13 | Native apps | Not started | Recommendation: Capacitor wrapper around the same web app. Needs Android Studio, Apple hardware and developer accounts. |
| 14 | Security, licensing | Partial | Key never in client. STAT-API: commercial use allowed under $100k/year (reported by owner; keep it in writing). ESPN and app-store questions open in [LICENSES.md](LICENSES.md). |

## Mobile import: the workflow that works today

1. **Automatic (private testing, DraftKings):** Import → username (remembered) → Find my contests → Track. Works only for contests STAT-API has a live or complete file for, and only with the private server.
2. **DraftKings file (works for every DraftKings contest after lock):** Import → Open DraftKings → contest → Export Lineups to CSV → back to Sweatboard → Choose file (or Share → Sweatboard on Android once installed). Re-import later for newly revealed players.
3. **Lineups only (DraftKings or FanDuel):** for a user's own lineups without the field.
4. **FanDuel field:** FanDuel offers no contest download to users. Only STAT-API's complete files after the contest ends are known so far.

Confirmed: DraftKings' mobile website does **not** show "Export Lineups to CSV"; the desktop site is needed. Still unverified: how often Android/iOS hand the link to the DraftKings app instead of the browser. Because of the desktop-mode step, automatic import is the easiest path wherever it's available.

## Native app plan (Phase 13)
Wrap the existing single-page app with Capacitor. Native extras: receive CSV/ZIP from the share sheet (Android intent filter, iOS share extension), open DraftKings in an in-app browser tab (Custom Tabs / SFSafariViewController keep the user's own login; Sweatboard never sees it), local notifications, persistent storage. No rewrite is needed. What the web version already does: share target on Android when installed, file picker everywhere, IndexedDB storage, offline app shell.
