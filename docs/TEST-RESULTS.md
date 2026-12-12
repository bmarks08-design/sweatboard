# Test results

All browser tests run headless Chromium through Playwright, mostly as an iPhone 13 or Pixel 7. "4× CPU" means Chrome DevTools CPU throttling at 4×, a stand-in for a mid-range phone. **No physical-device tests yet.**

## Baseline before changes (commit 8b2b245)
| Test | Result |
|---|---|
| t3, t4, t7 (NFL board, sample contest, outlook) | pass, no page errors |
| t8 with a real DraftKings contest file | pass |
| nba1, nhl1, mlb1, cfb1, cbb1 demos | pass (only blocked-network messages) |
| Live round trips NFL/NBA/NHL/MLB (ESPN → Sweatboard format → back) | identical |
| narrow (360 px) | fits |

## After changes (same suite)
Same results as baseline. Tests that used the old Upload sheet were updated to pick the "Just my lineups" tab first. `cfblive_rt` shows 4 vs 6 rows, a known leftover of earlier test state, not a data difference (same as before).

## Import and snapshot tests (imp1.js, imp2.js)
| Step | Result |
|---|---|
| Import STAT-API live JSON (5,112 entries), username auto-matched | 1 lineup found, "DraftKings snapshot taken 5:07 AM", ranks labeled calculated |
| Same file again | "You already had this exact file, so nothing changed." |
| Later snapshot with one more revealed player | "1 hidden spots filled in", lineup now 0 hidden |
| DraftKings' own ZIP for the same contest | merged into the same contest, "updated with the latest points", 0 fake swaps, known players kept |
| Second contest (50,000 entries) | contest chips shown, username picker works |
| All contests | combined lineups with contest names |
| Reload | both contests restored from IndexedDB |
| Remove one | only that contest removed |
| Page errors | none |

## STAT-API vs DraftKings file (same contest, 5,112 entries)
| Check | Result |
|---|---|
| Entries in both | 5,112 / 5,112 |
| Lineups differing (players and hidden spots) | 0 |
| Points differing | 0 |
| Revealed-player ownership vs DraftKings %Drafted | max difference 0.0065% |

## Large contests (synthetic fixtures, usernames "synthN", never shown in the app)
4× CPU, Pixel 7 profile.

| Entries | File | Parse | Load + match | Live ranks | Simulation | Render |
|---|---|---|---|---|---|---|
| 100 | — | 9 ms | 6 ms | 3 ms | 49 ms | 11 ms |
| 1,000 | 0.2 MB | 35 ms | 11 ms | 3 ms | 479 ms | 14 ms |
| 10,000 | 1.8 MB | 299 ms | 81 ms | 40 ms | 1.3 s | 53 ms |
| 50,000 | 9.3 MB | 1.6 s | 328 ms | 190 ms | 1.8 s | 164 ms |
| 100,000 | 18.6 MB | 4.8 s* | 771 ms | 529 ms | 2.9 s | 421 ms |

\*On the main thread. Through the real import (background parsing, shared objects, sliced simulation):

| Entries | Import to ready | Longest frame |
|---|---|---|
| 10,000 | 0.44 s | 0.24 s |
| 100,000 | 3.3 s | 1.4 s |
| 250,000 | 7.1 s | 3.6 s |

Targets: 10k under 3 s ✔, 100k under 15 s ✔, 250k under 30 s ✔, ranking under 2 s ✔, simulation under 5 s ✔, interface under 100 ms during import ✘ (see BUGS #1). 500k not run yet.

## Server (server/test/harness.mjs, real STAT-API for free calls, downloads from a local file)
| Check | Result |
|---|---|
| Find my contests (NFL, live only) | found the family test account's live contest after checking 52 contests; spent 1 record (that account's 1 lineup) |
| Find for MLB | "not available for this sport yet" |
| Field download, then repeat | 1 download, repeat served from cache |
| Repeat with ETag | 304 |
| Same snapshot after refresh window | free standings check only, no download |
| Daily limit | refused: "paused for the rest of today" |
| Would cross the reserve | refused: "paused until the monthly allowance resets" |
| Bigger than per-download limit | refused with the size |
| Admin without token | 404 |
| Access code missing | 403 |
| 70 requests in a minute from one client | 24 refused (limit 60/min) |
| Errors after pacing fix | 0 |

## End to end (auto1.js): app on localhost talking to the local server
Username → Find my contests (7.7 s) → Track → 5,112-entry field loaded, "DraftKings snapshot taken 5:07 AM". No page errors.

## STAT-API records spent during all of this
5,133 records (4,765,678 → 4,770,811). 5,112 of them were one accidental full download where `limit=2` was ignored; the rest were 4-entry test downloads and test-account lookups.

## Still to test
- STAT-API refresh during tonight's NBA/NHL games and Sunday's NFL windows.
- Real phones: DraftKings export on Android (app installed) and iPhone; share target on an installed Android app.
- Calibration of win/cash chances against final results.

## Live night test, Dec 11, 2026 (4:13 PM – 11:20 PM ET)
A simulated iPhone 13 (headless Chromium, New York time) kept the app open on three sports at once, each following one randomly chosen entrant from a real DraftKings contest file: NBA (SAS @ BOS showdown, 20,529 entries), NHL (2,345 entries) and college basketball (310 entries). ESPN requests were relayed through Node because ESPN blocks headless Chromium from this data center.

Coverage: the test container restarted six times, so the monitor only saw parts of the night (about 4:13–4:18, 7:21–7:33, 8:19–8:40, 8:52–8:59, 9:20–10:14, 10:28–10:33 and 11:16–11:20 PM ET). The LA @ SJ finish and the last college games were not captured. 165 state samples, 573 score changes timed.

| Measure | NBA | NHL | College basketball |
|---|---|---|---|
| Score changes timed | 45 | 35 | 493 |
| Delay after ESPN, median | 10 s | 0 s | 10 s |
| 90th percentile | 11 s | 10 s | 21 s |
| Worst | 21 s | 206 s (see bug 18) | 124 s (see bug 18) |
| Memory (JS heap) | 10–17 MB | 10 MB | 10 MB |
| Page size (DOM nodes) | 75–506 | 108–2,248 | 77–534 |

- App errors: none. All 273 non-font error lines were the monitor losing its browser when the container restarted; 27 were the blocked web fonts.
- Slow frames: 112 recorded, none over 200 ms (worst about 81 ms).
- Memory stayed flat over the night; no growth.
- NHL's 2,248 DOM nodes is the All view listing every skater on four games; normal.
- Finished games turned Final and stopped refreshing as expected. Contests re-imported cleanly after each restart (20 imports, same entrant followed each time).
- New features (Slate Breaker, highlights, projected finish, game picker, box score) ran from 10:28 PM on with no errors. Highlights seen: Slate Breaker HIT (T. Foerster, 3 goals, 43.5), Top scorer, Biggest dud (M. Robinson 12.25 at 31.8% owned), Hidden gems.
