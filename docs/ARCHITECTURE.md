# Phase 1 audit: how Sweatboard works

## Files
| File | What it is |
|---|---|
| `index.html` | The whole app: HTML, CSS and one script (~1,250 lines). No build step, no dependencies (JSZip loads from a CDN only for browsers without `DecompressionStream`). |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Installable web app: offline shell and Android share target. |
| `FORMAT.md`, `samples/` | The Sweatboard live-data format, for running your own stats server. |
| `server/` | Private Cloudflare Worker for STAT-API (not deployed). |
| `docs/` | This documentation. |

## Data flow
```
ESPN public feed ──► provider (espn) ──► S.games / S.players (raw stats) ──► scoring (DK, FD per sport) ──► rows, props, lineups
Own stats API (optional, Sweatboard format) ─┘
DraftKings CSV/ZIP ─┐
STAT-API JSON/CSV ──┼─► parsers ──► contest library (IndexedDB) ──► active contest ──► live ranks, ownership, win/cash simulation, root for/against
Sweatboard server ──┘   (merge by entry ID)                       └► "All contests" view: combined exposure
```

## Feature inventory (status after this phase)
| Feature | Status |
|---|---|
| Live DK/FD scoring: NFL, NBA, NHL, MLB, CFB, CBB | Working (ESPN). DST/K points are estimates. FD CFB PPR and FD CBB steal/block values unconfirmed. |
| Stars, player search, sport switcher | Working |
| Props with live chance of hitting, add-a-prop sheet | Working |
| Lineup file import (DK, FD) | Working |
| DK contest import (CSV, ZIP) | Working; now also STAT-API JSON/CSV |
| Multiple contests, all-contests view | New, working |
| Snapshot merge, hidden spots, late swap | New, working |
| Field ownership, exposure, leverage | Working (computed from the field) |
| Win outlook (Monte Carlo), cash chances, root for/against per lineup and overall | Working; calibration untested |
| Sport tags (foul trouble, penalty box, at bat, etc.) | Working |
| Demo mode when the feed is blocked | Working |
| Automatic import via server | Working against a local server; not deployed |
| Native apps | Not started |

## Scoring
Scoring tables live in `index.html` (`PT` per sport and site). NFL: DK (PPR, 300/100/100 bonuses) and FD (0.5 PPR). NBA: DK (double/triple-double bonuses) and FD (stl/blk 3). NHL and MLB per DK/FD published rules as implemented earlier. CFB uses NFL rules without K/DST; CBB uses NBA rules with halves and five fouls. Captain/MVP multipliers come from `MULT()` and are applied once, at lineup total time.

## Rooting and probabilities (existing method, unchanged)
- Each remaining player gets a rest-of-game projection: their current pace blended with a position baseline, scaled by time left. Teammates move together (a shared team factor), defenses move against the opposing offense.
- Hidden roster spots count as an average player at that slot with the whole game left. They are never zero.
- 500 simulations of the rest of the slate give each of your lineups a win and a cash chance. The cash line comes from the places paid.
- **Root for / against** uses the actual competing lineups: for each of your lineups, the lineups just ahead of it and the ones close enough behind to pass it. A player's swing is how much more of him you have than those lineups, times what he has left. It's weighted toward your lineups that can still cash or win. So a player who's lightly owned overall but heavily owned by the lineups near you shows up correctly.

## Security
- No keys in the client or repo. The STAT-API key lives only as a server secret.
- Data the app keeps (stars, props, contests, usernames) stays on the device.
- User input is escaped before display (`esc()`).
