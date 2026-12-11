# Decisions

| Date | Decision | Why |
|---|---|---|
| Dec 11 | Live points keep coming from Sweatboard's own scoring of ESPN stats. | ESPN updates during play; STAT-API's contest files are snapshots, and its live `player_stats` refresh is unverified. |
| Dec 11 | STAT-API is used for the **field**: the live file when one exists, complete files after games. | Its live file is DraftKings' own file (verified identical), so it can replace the manual download for those contests. |
| Dec 11 | Ownership is computed from the field, never from projections. Players still hidden show "Field % after kickoff". | Computed ownership matched DraftKings within 0.007%. Projected ownership is out of scope. |
| Dec 11 | Merge snapshots by DraftKings entry ID; match roster spots by slot type and player, not by position in the list. | DraftKings and STAT-API list slots in different orders; matching by position created fake "late swaps" in testing. |
| Dec 11 | Never overwrite a known player with a hidden one, and keep entries missing from a newer file. | "Previously available information is not overwritten by missing data." |
| Dec 11 | The server re-downloads a contest only when its snapshot time changes (free standings check), at most every 4 minutes. | No incremental API exists; a full download costs 1 record per lineup. |
| Dec 11 | "Find my contests" checks live contests only by default (finished ones on request), 4 at a time, paced ~9 calls/s. | A miss is free, but STAT-API rate-limits above ~10 calls/s sustained. |
| Dec 11 | Budget guard defaults: 150,000 records/day, 60,000 per download, 10% monthly reserve. | Fits ~5.2M records over 20 days with room for several big contests a day. |
| Dec 11 | Server counters and "not in this contest" results stay in memory; KV writes only on spend, errors or every 10 minutes. | Cloudflare's free KV allows ~1,000 writes a day. |
| Dec 11 | Cloudflare Worker + KV for the server. | Free tier fits a family app; no server to maintain. Durable Objects or R2 only if needed. |
| Dec 11 | Web share target now; Capacitor wrapper later for app stores. | Share-to-Sweatboard works today on Android when installed; Capacitor reuses the same code. |
| Dec 11 | The automatic-import option only appears when a server is set in Settings. | Keeps STAT-API data out of the public app until display rights are confirmed. |
| Dec 11 | Import sheet leads with "use the desktop site" instead of hiding it. | Confirmed on a real phone: DraftKings' mobile site has no Export button. |
| Dec 11 | STAT-API features can go public (no more "private testing" labels). | Owner reports STAT-API allows commercial use under $100k/year. |
| Dec 11 | Deploy the server on Cloudflare's free tier. | It's what saves the most STAT-API records: each contest is downloaded once for everyone and only re-downloaded when DraftKings has a newer file. |
| Dec 11 | MLB, CFB and CBB are not offered for automatic import. | Their STAT-API league ids aren't verified. |
