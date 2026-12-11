# Sweatboard data format

The app reads live stats in one shape, called the Sweatboard format. Where those stats come from is up to a **provider**. Today the provider is ESPN's public feed. To switch sources, you write a new provider or run your own stats server that serves this format. The rest of the app (DK/FD scoring, props, contest uploads, win outlook, root for/against, tags) doesn't change.

## Using your own stats server

In the app, open **Settings → Your stats API** and enter the server's base URL, e.g. `https://stats.yoursite.com`. The app then makes these requests:

| Request | Returns | Required |
|---|---|---|
| `GET {url}/{sport}/live.json` | `{ "games": [Game, ...] }` | Yes |
| `GET {url}/{sport}/games/{gameId}.json` | `Detail` | Only for games that have no `detail` inside `live.json` |
| `GET {url}/{sport}/rosters/{teamId}.json` | `{ "players": [{ "name", "pos", "inj" }] }` | No, but it lets users find and star players before they record a stat, and it supplies positions and injuries |

`{sport}` is `nfl`, `nba`, `nhl`, `mlb`, `cfb` (college football) or `cbb` (men's college basketball). The server must send `Access-Control-Allow-Origin: *`, because the app calls it from the browser.

The cheapest setup is to put every game's `detail` inside `live.json`. Then each phone makes **one request** per refresh, and that one file can sit on a CDN or a storage bucket. The app refreshes every 30 seconds while games are live and every 5 minutes otherwise.

Working examples, built from ESPN data by the app's own ESPN provider: [`samples/nfl-live.json`](samples/nfl-live.json), [`samples/nba-live.json`](samples/nba-live.json), [`samples/nhl-live.json`](samples/nhl-live.json), [`samples/mlb-live.json`](samples/mlb-live.json).

## Game

```json
{
  "id": "501", "date": "2026-12-11T00:10:00Z",
  "state": "in",                     // "pre" | "in" | "post"
  "period": 3, "clock": "5:00", "clockSec": 300, "half": false,
  "home": { "id": "25", "abbr": "OKC", "name": "Thunder", "score": 80 },
  "away": { "id": "7",  "abbr": "DEN", "name": "Nuggets", "score": 78 },
  "poss": "7",                       // NFL only: team id with the ball, or null
  "rz": false,                       // NFL only: in the red zone
  "down": "2nd & 6 at PHI 14",       // NFL only, optional
  "pp": "6",                         // NHL only: team id on the power play, or null
  "inh": "top",                      // MLB only: "top" | "bot" | "mid" | "end" of the inning in `period`
  "sit": { "outs": 1, "b1": "l2", "b2": "", "b3": "" },  // MLB only: outs and who is on base (player ids), optional
  "detail": { ... }                  // optional Detail, see below
}
```

The NFL team `name` must be the nickname ("Eagles"), because DraftKings names a team's DST that way.

## Detail

```json
{
  "players":  [ { "name": "Jalen Hurts", "id": "123", "teamId": "21", "team": "PHI", "pos": "QB", "stats": { ... } } ],
  "dst":      [ { "teamId": "21", "stats": { "sk": 2, "dInt": 1, "fr": 0, "dTD": 1, "sf": 0, "pa": 17 } } ],
  "injuries": [ { "name": "Jake Ferguson", "status": "Questionable" } ]
}
```

`dst` is NFL only. Each entry in `players` is a full replacement for that player's stats, not an increment. Leave out any stat that is zero.

### NFL player stats

| Key | Meaning | Key | Meaning |
|---|---|---|---|
| `cmp` `att` | completions / attempts | `pYd` `pTD` `int` | pass yards, TDs, interceptions |
| `car` `rYd` `rTD` | carries, rush yards, rush TDs | `tgt` `rec` `reYd` `reTD` | targets, catches, rec yards, rec TDs |
| `fl` | fumbles lost | `retTD` | kick/punt return TDs |
| `twoPt` | 2-pt conversions (passer, runner or catcher) | | |
| `fgm` `fga` `fgLong` | kicker FGs made, attempted, longest | `fgD` | list of each made FG's distance, e.g. `[52, 38]` |
| `xpm` `xpa` | extra points made, attempted | | |

### NFL DST stats

`sk` sacks · `dInt` interceptions · `fr` fumble recoveries · `dTD` defensive and return TDs · `sf` safeties · `pa` points allowed, by DraftKings rules: leave out defensive TDs and safeties scored against this defense.

### NBA player stats

| Key | Meaning | Key | Meaning |
|---|---|---|---|
| `mn` | minutes | `bp` | points |
| `bFgm` `bFga` | FG made / attempted | `tpm` `tpa` | 3PT made / attempted |
| `ftm` `fta` | FT made / attempted | `reb` `ast` `stl` `blk` `to` | rebounds, assists, steals, blocks, turnovers |
| `pf` | personal fouls | `tech` | technical fouls |
| `ej` | `true` if ejected | `on` | `true` if on the floor right now |
| `starter` | `true` if he started | `dnp` | `true` if he didn't play |

### NHL player stats

Skater positions are `C`, `W` (LW and RW count as W) or `D`. Goalies are `G`.

| Key | Meaning | Key | Meaning |
|---|---|---|---|
| `hG` `hA` | goals, assists | `sog` | shots on goal |
| `hBlk` | blocked shots | `ppp` `shp` | power-play points, short-handed points |
| `soG` | shootout goals | `toi` | time on ice in **seconds** |
| `pim` | penalty minutes | `hits` `pm` | hits, plus/minus (display only) |
| `boxLeft` | seconds left on a penalty he is serving now | `ej` | `true` if ejected (game misconduct or match penalty) |
| `sa` `ga` `sv` | goalie: shots against, goals against, saves | `gW` `gOTL` | goalie win / OT loss: `1` once the game is final |
| `so` | goalie shutout: `true` once final, if he played the whole game | | |

A `Detail` for an NHL game can also carry `"pp"` (the team id on the power play). The app uses it for the scoreboard marker and the PP tag.

### MLB player stats

Positions are `P`, `C`, `1B`, `2B`, `3B`, `SS` or `OF`. Send `DH` hitters with their fielding position, or leave `pos` empty and let the app take it from DK/FD's file.

Hitting:

| Key | Meaning | Key | Meaning |
|---|---|---|---|
| `ab` `h` | at bats, hits (all hits, including extra-base hits) | `h2` `h3` `hr` | doubles, triples, home runs |
| `r` `rbi` | runs, RBIs | `bb` `hbp` | walks, hit by pitch |
| `sb` | stolen bases | `bk` | strikeouts (display only) |
| `bo` | batting-order slot, 1 to 9 | | |

Pitching:

| Key | Meaning | Key | Meaning |
|---|---|---|---|
| `outs` | outs recorded (IP × 3, so 5.1 IP = 16) | `pc` | pitches thrown |
| `pH` `pR` `pER` | hits, runs, earned runs allowed | `pBB` `pHBP` `pK` | walks, hit batters, strikeouts |
| `pW` `pL` `pSV` | `1` for the win, loss or save | `pCG` `pSHO` `pNH` | `1` for a complete game, shutout, no-hitter (once final) |

Lineup changes and the live situation (all optional, but they drive the tags):

| Key | Meaning |
|---|---|
| `sub` | how he came in: `"PH"`, `"PR"`, `"RP"` (relief pitcher) or `"DEF"` (defensive sub) |
| `subFor` | name of the player he replaced |
| `out` `outWhy` | `true` once he has left the game; `outWhy` is `"PH"`, `"PR"`, `"pulled"` (pitcher) or `"sub"` |
| `ej` | `true` if ejected |
| `up` | `1` at bat, `2` on deck, `3` in the hole (`lead: true` with `1` when he leads off the next half-inning) |
| `base` | `1`, `2` or `3` if he is on that base now |
| `pitching` | `true` for the pitcher on the mound now |
| `role` | `"off"` if his team is batting, `"def"` if it is fielding |

A `Detail` for an MLB game can also carry `"inh"` and `"sit"`, which update the game's inning half and situation.

### College football and college basketball

`cfb` uses the NFL player stats and `cbb` uses the NBA player stats, with these differences:

- **CFB:** no `dst`, and no kickers. Positions are `QB`, `RB` or `WR`. A `TE` is shown as `WR`, because that's how DraftKings and FanDuel list them.
- **CBB:** positions are `G` or `F` (a `C` counts as `F`). `period` is the half: `1`, `2`, then `3` and up for overtime. A 20-minute half is `clockSec` 1200. Players foul out at 5 `pf`.
- **Both:** a team can carry `"rank"` (AP or CFP rank, `0` if unranked). Until the user picks games, the app follows games with a ranked team.

A college day can have 100+ games, so the app only asks for `games/{id}.json` and rosters for the games the user follows. Putting every game's `detail` in `live.json` still works, but it makes the file big.

## What the app does with it

The app works out everything else itself: DK and FD points, bonuses, Captain/MVP multipliers, foul trouble, prop odds, contest ranks and the win outlook. A provider only reports what happened in the game. It never calculates fantasy points.
