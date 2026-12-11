# Feature matrix

✔ works · ◐ partial · ✘ not available · ? unverified

## Live scoring (ESPN)
| | NFL | NBA | NHL | MLB | CFB | CBB |
|---|---|---|---|---|---|---|
| DK points | ✔ (DST/K estimated) | ✔ | ✔ | ✔ | ✔ | ✔ |
| FD points | ✔ | ✔ | ✔ | ✔ | ◐ PPR unconfirmed | ◐ stl/blk unconfirmed |
| Game tags | possession, red zone | fouls, tech, ejected, on floor | penalty box, PP, TOI | at bat/on deck, pitching | possession | fouls (5) |
| Props | ✔ | ✔ | ✔ | ✔ | ✔ manual | ✔ manual |

## Contest field
| Source | DraftKings | FanDuel |
|---|---|---|
| User's own file (CSV/ZIP) | ✔ whole field after lock | ✘ FanDuel offers only the user's own lineups |
| STAT-API live file | ◐ some contests (52 of 256 on NFL Thu–Mon) | ? none seen |
| STAT-API complete file | ✔ after games (most contests) | ✔ after games (many contests) |
| Hidden spots handled | ✔ | ✔ |
| Ownership | ✔ computed from field (revealed players) | ✔ when a field file exists |
| Captain/MVP ownership separate | ✔ | ✔ |

## STAT-API by sport (contest files)
| | NFL | NBA | NHL | MLB | CFB | CBB | PGA |
|---|---|---|---|---|---|---|---|
| Live file | ✔ some | ? tonight | ? tonight | ? offseason | ? | ? | ✘ none seen |
| Complete file | ✔ | ✔ | ✔ | ? | ? | ? | ? |
| Offered in automatic import | ✔ | ✔ | ✔ | ✘ | ✘ | ✘ | ✘ |

## Platform
| | Web (now) | Android app (Capacitor) | iOS app (Capacitor) |
|---|---|---|---|
| File picker | ✔ | planned | planned |
| Share-to-Sweatboard | ✔ Android Chrome once installed | planned | planned (share extension) |
| Open DraftKings in browser | ✔ link (app may intercept) | planned Custom Tab | planned SFSafariViewController |
| Contests kept after restart | ✔ IndexedDB | ✔ | ✔ |
| Notifications | ✘ | planned | planned |
