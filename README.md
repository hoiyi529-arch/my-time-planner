# My Time 2.0

Personal Daily Planner PWA. Local-only data remains stored in `localStorage` under the compatible key `mytime_v1`.

## 2.0 changes
- Simplified Tasks to today / tomorrow planning; estimated duration is optional.
- Daily shows available time, total estimated To-do time and remaining / over-capacity time.
- Daily and Tasks share completion state; completing a task removes its timeline block without shifting other tasks.
- Timeline remains a flexible planning aid with hourly rows and proportional half-hour durations; overlapping planned tasks are rejected.
- Overdue unfinished tasks prompt the user to move to today, tomorrow, keep the old date, or delete.
- Roster uses the requested shift ordering and shift definitions; FM is migrated to M.
- Removed per-shift sleep template settings; daily sleep records remain available.
- Existing local data structure is retained to support migration from v1.15.

## Deploy
Upload `index.html`, `app.js`, `sw.js`, `manifest.webmanifest`, `icon.svg`, and `README.md` to the repository root. Export a JSON backup before updating. Do not clear Chrome site data.
