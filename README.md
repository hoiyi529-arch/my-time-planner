# My Time v1.14

Personal Daily Planner PWA. Local-only data is stored in `localStorage` under the existing key `mytime_v1`.

## v1.14 updates
- Fixed task date validation and replaced the text date prompt with the native date picker (limited to yesterday, today, and tomorrow).
- Made the daily timeline height adaptive to the latest visible event, with a control to expand to all 24 hours.
- Applied the existing Must / Should / Could priority colors to scheduled task blocks.
- Added a visible “取消安排” action to scheduled task blocks while keeping drag-to-move.
- Bumped the service worker cache version to ensure updated assets are fetched without clearing site data.

## Deploy
Upload the six app files (`index.html`, `app.js`, `sw.js`, `manifest.webmanifest`, `icon.svg`, `README.md`) to the repository root. Do not clear Chrome site data; export a JSON backup before updating.
