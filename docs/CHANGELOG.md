# Changelog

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
