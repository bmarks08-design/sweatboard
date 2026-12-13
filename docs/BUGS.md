# Known issues

| # | Severity | Issue | Status |
|---|---|---|---|
| 1 | Medium | On a 4×-throttled CPU, importing 100k entries still freezes the screen for up to 1.4 s (250k: 3.6 s) while ranks are first computed and the contest is saved. | Open. Plan: compute ranks in the worker and save the contest from a worker. |
| 2 | Medium | The win/cash simulation takes ~3 s of CPU at 100k entries (now in 30 ms slices, so the screen stays usable, but results arrive later). | Open. Plan: move it to a worker with typed arrays. |
| 3 | Low | The summary card doesn't redraw while the username box has focus, so a tap right after typing can be swallowed. | Open (pre-existing). |
| 4 | Low | Contests from STAT-API's live file have no live per-entry payouts; Sweatboard uses the "places paid" setting for the cash line. | Open. Plan: use `/payouts` ladder when imported automatically. |
| 5 | Info | Tag push (`git push --tags`) is refused by this environment's Git proxy; restore point is a branch instead. | Worked around. |
| 6 | Fixed | Merging a DraftKings file into a STAT-API snapshot reported hundreds of fake late swaps (slot order differs). | Fixed: match by slot type and player. |
| 7 | Fixed | Merging a DraftKings file replaced the contest's real name with "DK contest …". | Fixed. |
| 8 | Fixed | Parallel lookups on the server overwrote each other's usage counts. | Fixed: per-request tally, one write. |
| 9 | Fixed | On the live server, "Find my contests" for NFL failed: Cloudflare's free plan allows 50 outside calls per request and the slate had 52 live contests to check. | Fixed: the server searches in rounds of about 40 (`next`/`from`), and the app keeps asking until all are checked. |
| 10 | Medium | A download's charge appears in the *next* call's quota headers, so the server books it late and under the wrong endpoint. Totals and the budget guard catch up on the next call. | Open. Plan: book a download at its known cost (lineup count) and reconcile with the headers. |
| 11 | Fixed | NHL shots on goal always 0 (found live Dec 11): ESPN's box score now labels shootout goals "SOG" and shots on goal "S". Broke SOG points, the 5+ shot bonus and SOG props. | Fixed: read columns by ESPN's data keys first; never treat a shootout column as shots. Checked live: 36/36 skaters match. |
| 12 | Fixed | Points were rounded to one decimal (6.75 showed as 6.8), so they didn't match DraftKings. | Fixed: actual points show exactly (up to 2 decimals); only estimates (likely winning score, cash line, swing) stay at one decimal. |
| 13 | Fixed | The "Places paid" picker sat in the middle of the Win outlook explanation. | Fixed: moved to the top of Win outlook, under the heading. |
| 14 | Fixed | Game scores scrolled away when you scrolled down. | Fixed: the score strip stays pinned under the header. |
| 15 | Open | CBB: for 30–60 s after importing, players on teams whose rosters aren't loaded yet count as 0. | Plan: load all rosters right after import. |
| 16 | Open | Filter chips overlap on iPhone-width screens when the Games chip is shown (college). | Plan: let the chip row scroll or wrap. |
| 17 | Open | NHL (and maybe CBB) "likely winning score" is too high: per-player swing in the simulation is too wide. | Plan: calibrate with tonight's final results. |
| 18 | Fixed (not yet pushed) | When no followed game was live the app checked every 5 minutes, so a game's first goal or basket could show up to 5 minutes late (NHL 206 s at LA @ SJ puck drop; one college game 124 s). | Now checks every 30 s from 15 minutes before a followed game starts. |
| 19 | Open | Test container restarts kill the overnight monitor; six gaps on Dec 11. Not an app bug. | Run long tests in shorter, re-armed blocks. |
| 20 | Fixed | NBA, NHL and college basketball kept showing yesterday's games the next morning, because ESPN's default scoreboard day rolls over late (still Dec 11 at 10:45 AM ET on Dec 12). | The app now asks ESPN for the phone's date; until 6 AM it keeps last night's slate so late games can finish. |
| 21 | Fixed | Brandin Podziemski shown as ejected: his "free throw flagrant 2 of 2" matched the Flagrant 2 rule. | Only the foul itself (Flagrant Foul Type 2) counts. |
| 22 | Fixed | Charles Bassey shown as D (reads as doubtful): ESPN lists NBA probable/questionable as Day-To-Day. | Shown as DTD. |
| 23 | Fixed | FanDuel lineup CSV showed 7 of 9 spots, which skewed ownership. | FanDuel NBA uses combined spots (G/F, F/C) the parser did not know. Now all 9 load. |
