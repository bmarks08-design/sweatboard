# API audit: what each data source really provides

Everything here was tested with real calls on Dec 11, 2026 unless it is marked **unverified**. STAT-API base: `https://api.stat-api.com/api/v1`, key sent as `Authorization: Bearer`. Every STAT-API answer carries `X-Quota-Limit`, `X-Quota-Used` and `X-Quota-Remaining`.

## STAT-API: DFS endpoints

| Endpoint | Records (Pro) | Live during contest? | Verified notes |
|---|---|---|---|
| `GET /dfs/slates?operator=&date=` | 0 | yes | `state` Prelock / Started / Completed, `contest_count`, `lineup_contest_count`, `complete_file_count`. Operators `draftkings`, `fanduel`. League ids: 1 NFL, 2 NBA, 4 NHL, 5 PGA. MLB, CFB and CBB ids are **unverified**. |
| `GET /dfs/contests?slate_id=` | 0 | yes | Per contest: `lineups_status` (`none` / `live` / `available`), `complete_file`, `file_lineups`, `partial_lineups_count`, `file_sampled`, `entry_count`, fees in cents. |
| `GET /dfs/contests/{id}` | 0 | yes | Same, plus `attributes.live_telemetry` (fill %, minutes to lock). |
| `GET /dfs/contests/{id}/standings?limit&from_row` | 0 | snapshot only | Rank, username, points, `user_entries`, plus `contest.live.read_at` and `stored_lineups`. 202 `waiting_for_contest` before any file. A `username` filter is **ignored**. |
| `GET /dfs/contests/{id}/download?format=json\|csv` | **1 per lineup** | **yes, for "live" contests** | The whole field: every entry with stable `entry_id`, every roster spot as a `player_pool` id, `hidden_slots` for players whose games haven't started (CSV says `LOCKED`). `limit` is **ignored**: you pay for the whole field. Response headers `X-Total-Entries`, `X-Partial-Lineups`. |
| `GET /dfs/contests/{id}/users/{name}/lineups` | 1 per lineup of that user | same as download | 404 when the user isn't in the contest, and the 404 costs 0. Used for "find my contests". |
| `GET /dfs/contests/{id}/ownership` | 1 per 100 lineups, min 5 (from STAT-API's site code, **unverified by a paid call**) | **no** | Mid-contest it answers `reason: contest_not_final` at 0 records. |
| `GET /dfs/contests/{id}/payouts` | 0 | yes | Full ladder: `min_position`, `max_position`, `amount` (cents). |
| `GET /dfs/player_stats?slate_id=` | 0 | **unverified** | Operator fantasy points with a stat breakdown. Only final values seen so far. Live refresh measured tonight (see TEST-RESULTS). |
| `GET /dfs/slate_players?slate_id=` | 0 | n/a | Player pool and salaries. Used by STAT-API's own download center. |
| `GET /dfs/contests/{id}/projections`, `/dfs/slates/{id}/ownership` | 0 | n/a | Projections and **projected** ownership. **Not used**: Sweatboard shows no projections. |
| `/dfs/slates/{id}/lines`, `/props`, `/injuries`, `/dfs/contests/{id}/stacks` | 0 | n/a | Exist (found in STAT-API's site code). Not used yet. |

### Download charges show up late in the quota headers (Dec 11)
The live server re-downloaded contest 163253604 (5,112 lineups) that this key had already downloaded earlier. The download's own `X-Quota-Used` header barely moved (+2), but the next call showed +5,112. So a re-download is charged in full, and the charge appears in the headers of a later call, not the download itself.

### Live check, Dec 11 2026, 9:20 PM ET (free calls only; quota stayed at 4,775,925)
- Live lineups during games: 52 of 350 NBA (SAS @ BOS) contests and 50 of 219 NHL contests had `lineups_status: live`, including the $350K NBA Cup Special (20,588 entries) and the NHL $40K Overload (2,352).
- Snapshots *are* refreshed during games: four live contests all had `live.read_at` within 30 seconds of 02:14 UTC, about 75–135 minutes after their kickoffs. Measured over 45 minutes on the NHL $40K Overload: new snapshots every **15 minutes** (:14, :29, :44, :59), then every **3 minutes** from 9:59 PM ET as games neared their end. Free to read; quota unchanged. The server's 4-minute re-check interval fits this.
- `dfs/player_stats` is not live: the NBA slate listed 68 players with no `fantasy_pts` mid-game; the NHL slate listed none. Live scoring must keep coming from the box score feed.

### Rate limit (measured)
Short bursts of about 30 requests a second pass. 10 a second sustained for 150 requests: no errors. 16 a second sustained: `429 Rate limit exceeded. Retry after 1 seconds` with `Retry-After: 1`. No rate-limit headers otherwise. The server paces calls 110 ms apart and retries a 429 once or twice.

### Live contest data: the key findings
1. **STAT-API does have DraftKings' live contest file for some contests.** On the NFL Thu–Mon slate, 52 of 256 contests are `lineups_status: live`. The other 204 say `none`. What decides which contests get a live file is **unverified**: it isn't size (a 4-entry winner-take-all was live).
2. **The live file is DraftKings' own file, unchanged.** For a 5,112-entry contest, all 5,112 lineups, points and hidden spots matched the DraftKings CSV exactly.
3. **Ownership can be computed from it.** Ownership of every revealed player, computed from the live download, matched DraftKings' `%Drafted` within 0.007%. Players in games that haven't started are hidden in every lineup, so their ownership is unknown until kickoff. Sweatboard shows "Field % after kickoff" for them, never 0.
4. **Refresh: one snapshot so far.** That contest's `read_at` was 05:07 UTC, about 35 minutes after Thursday's game ended, and it hadn't changed 13 hours later. Whether STAT-API takes a new snapshot after Sunday's early and late windows is **unverified**. It needs a Sunday check.
5. **Live payouts per entry and per-player live points are null** in the live file. The payout ladder endpoint works.
6. **No incremental update exists.** No `since` or delta parameter is documented or seen in STAT-API's own client. Each refresh is a full download. So Sweatboard's server re-downloads only when `read_at` changes (checked free through standings).

### Contest Download Center (stat-api.com/tools/download-center)
It's a web page on top of the same API. Its code calls `/dfs/contests/{id}/download` for lineups, `/standings`, `/payouts`, `/ownership`, `/player_stats`, `/slate_players`, plus a season ZIP bundle (`dfs.contests.bundleFile`) for **completed** contests. It labels lineups "ready" only when `complete_file` is true, and "after games" otherwise. It gives **no data the API doesn't**. The live snapshot is reachable through the API directly.

### DraftKings vs FanDuel
- **DraftKings:** live files exist for some contests (above). Complete files arrive after completion for many contests (e.g. 778 of 793 on the MIN@NE showdown).
- **FanDuel:** complete files exist after completion (e.g. NBA Main: 92 of 153 contests). No live FanDuel file seen yet. FanDuel's NFL Thu–Mon slate shows 0 contests in STAT-API. **Unverified:** whether FanDuel ever gets live files.

### Sports
- **NFL:** verified (above).
- **NBA, NHL:** complete files after games verified; live behavior measured tonight.
- **PGA:** live contests had no lineups.
- **MLB:** offseason, untested.
- **CFB, CBB:** not in STAT-API's league list as seen. Untested.

## ESPN (live stats)
The public `site.api.espn.com` scoreboard and summary feeds, used by the app today. No key; unofficial and undocumented. Refresh measured earlier at about 15–60 s behind live. Sweatboard computes DK and FD points from ESPN stats with its own scoring code. Best source for clocks, possession, red zone, play-by-play tags (fouls, penalty box, at bat) and injuries.

## Which source for what

| Data | Best source | Fallback |
|---|---|---|
| Live fantasy points | Sweatboard scoring of ESPN stats | STAT-API `player_stats` (if live refresh is confirmed tonight) |
| Raw stats, clocks, possession, red zone, sport events, injuries | ESPN | — |
| Contest lineups (whole field) | DraftKings CSV/ZIP imported by the user; STAT-API download for "live"/complete contests | — |
| Contest ownership | Computed from the field (CSV or STAT-API download) | STAT-API `/ownership` after final |
| Standings | Calculated live by Sweatboard (labeled "calculated") | STAT-API snapshot ranks (labeled with snapshot time) |
| Payout structure | STAT-API `/payouts` | User's "places paid" setting |
| Final results | STAT-API complete file / standings after final | DraftKings final CSV |

## Player props check (Dec 12, 2026)
`/dfs/slates/{id}/props` and `/lines` answer 200 with an empty list for every DraftKings NBA and NHL slate today (showdown and classic), at 0 records. League paths (`nba/props`, `nba/odds`, `nba/lines`, `nba/player_props`, `nfl/props`, `nhl/odds`) and top-level `props`/`odds` are 404 "not in the public allowlist". This key has no prop lines.
