# Changelog

## FanDuel combined roster spots

- FanDuel NBA lineup files now load all 9 spots. The G/F and F/C columns were being dropped, which skewed exposure and ownership.

## Dec 13, 2026: Plays view, ejection and injury-tag fixes

- **Plays** (new tab next to DFS pts and Props): every play from ESPN's play-by-play as a card, with a colored header (TOUCHDOWN, FIELD GOAL, BIG PLAY for 20+ yards, RED ZONE, TURNOVER, SACK, GOAL, 3-POINTER, DUNK, BLOCK, STEAL, HOME RUN, STRIKEOUT...), the game score and clock, ESPN's description, and each player in the play with the points it gave him and his total. On NFL scoring plays and turnovers the defense's change shows too. Filters: Big plays, All plays, My players.
- The same cards are in each game's box score sheet, under a new Plays tab.
- Fixed: a player was marked ejected after making a flagrant free throw ("free throw flagrant 2 of 2" read as a Flagrant 2). Only an actual Flagrant Foul Type 2 counts now.
- Fixed: ESPN's NBA "Day-To-Day" showed as **D**, which reads as doubtful. It now shows **DTD** in amber; Q, P, D, O and IR keep their meaning.

## Dec 12, 2026 (later): smarter ticker, bonus moments

- Highlights (top scorer, Slate Breaker, top value, biggest dud, hidden gem) appear in the ticker once every 5 minutes, or once when a new one happens. The rest of the ticker is plays.
- Big moments cut into the ticker right away, with the label flashing: goals, hat tricks, touchdowns, home runs, and anything that earns a DraftKings bonus: double-doubles and triple-doubles (NBA and college), 100 rushing or receiving yards and 300 passing yards (NFL and college), 5 shots on goal, 3 blocked shots and 3 points (NHL). Each shows the points it was worth and the new total, in the site you picked.
- The ticker no longer restarts when a regular play comes in; new plays join on its next pass.
- Hold the ticker with your finger to stop it; let go and it continues.

## Dec 12, 2026: goal and touchdown celebrations, team search

- **GOAL!** banner for NHL goals with the scorer, PP or shorthanded goal, the points it was worth and his new total. **HAT TRICK!** gets its own bigger banner (DraftKings adds its +3 bonus).
- **TOUCHDOWN!** banner for NFL and college football. Rushing TD: +6 and his total. Passing TD: QB and receiver together, QB +4 and receiver +6, each with his total. Catches and passes that ESPN reports a refresh apart are paired up.
- All highlights and banners use the site you pick: DraftKings points on DraftKings, FanDuel points on FanDuel.
- The play bar under the scores is now a running ticker, like ESPN's bottom line: highlights first, then the 10 latest plays, scrolling at a steady pace. Its label flashes GOAL!, TOUCHDOWN! or HAT TRICK! when one happens. Press and hold to pause it.
- Search finds teams too: abbreviation (MIL), nickname (Bucks), city or school (Milwaukee), or full name.

## Dec 12, 2026: Slate Breakers, highlights, projected finish, game picker, box scores

- **Slate Breaker tag** on player cards. It appears once at least a quarter of his game is played and his pace (DraftKings points so far ÷ share of the game played) clears the ceiling for his sport and position: NBA 65 (45 for players under $5k), NFL 35 (TE and players under $5k: 25), CFB QB 45 / RB-WR-TE 35, MLB pitcher 40 / hitter 25, NHL skater 30 / goalie 35, college basketball 50. When salaries are known, the value multiplier must clear too. It changes to **Slate Breaker HIT** when he actually reaches the ceiling.
- **Highlights flash in the pinned bar**: Slate Breaker pace and HIT, top scorer and lead changes, top value and lead changes (when salaries are known), biggest dud, and hidden gems (under-owned players producing, when a contest is loaded).
- **Root for / against** now shows "▲ N spots" or "▼ N spots": how many places your best lineup moves if that player scores the points he has left. The old swing number is gone.
- **Projected finish**: projected final score and rank for each of your lineups, from the pace of every player in the field.
- **Games picker for every sport**: untick a game to take its players off the screen. Contest scoring still counts every game.
- **Live box score** for any game, from the Games picker or the Box score button when one game is selected. It updates while open.
- **Top stacks** for NFL and college football: QB plus his two best pass catchers.
- **Text size** setting (Smallest, Compact, Normal). Compact is the new default; player names are smaller.
- "Next tip-off", "Next puck drop" and "Next first pitch" instead of "Next kickoff" outside football.

## Dec 11, 2026 (live test night)
- Live play feed under the scores ("J. Tatum · 2-pointer (6 pts) · +2 → 18.5"), newest first, pinned with the scores while you scroll. Stat corrections show as "removed" in red.
- Green/red point change badges on players for a minute after their points change.
- Refreshes every 15 seconds while 4 or fewer followed games are live (30 seconds with more).
- DFS points shown exactly (6.75, not 6.8); Places paid picker moved to the top of Win outlook; scores pinned while scrolling.
- NHL shots on goal fixed (ESPN now labels shootout goals "SOG").

## Dec 11, 2026: server live, import wording
- Sweatboard server deployed on Cloudflare (free plan, access code required). "Find my contests" searches big slates in rounds and shows progress ("40 of 52 checked").
- Import sheet: DraftKings' mobile site has no Export button, so step 1 now walks through the desktop site in the phone's browser.
- Docs: STAT-API allows commercial use under $100k a year.

## Dec 11, 2026: guided import and contest library
- Import button replaces "Upload DK file". The sheet opens on "Whole contest · DK" with two numbered steps and an **Open DraftKings** button. Platform-specific help for when the DraftKings app intercepts the link.
- Reads DraftKings ZIPs natively (no CDN needed in modern browsers), DraftKings CSV, and STAT-API contest files (JSON or CSV).
- Usernames are remembered; if the saved one isn't in a file, any username used before that is in the file is picked automatically.
- Multiple contests kept on the device. Contest chips above your lineups; "All contests" combines your lineups and exposure across contests.
- Importing a newer file for the same contest merges it: newly revealed players fill hidden spots, late swaps are applied, entries missing from the new file are kept, and an identical file is reported as already up to date.
- Field ownership for players whose games haven't started shows "Field % after kickoff" instead of a number.
- Each contest shows where its lineups came from and when ("DraftKings snapshot taken 5:07 AM"), and live ranks are labeled as calculated, not official.
- Settings: DraftKings and FanDuel usernames; a "Sweatboard server" field for automatic import.
- Installable web app: manifest, icons, service worker. On Android, once installed, files can be sent to Sweatboard from the Share menu.
- Performance: contest files over 1.5 MB are parsed on a background thread; identical roster spots share one object; the win/cash simulation yields every 30 ms.
- New `server/`: private Cloudflare Worker for STAT-API.

## Earlier
- CFB, CBB, easier prop entry, sport dropdown (8b2b245)
- MLB (0778649), NHL (de53c40), provider refactor (2c098ee), NBA tags (a580d9c), NFL board, props, contests, showdown, win outlook.
