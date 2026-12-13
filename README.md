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


## v1.15 日期與時間操作分離
- 「安排日期」只更新任務日期，任務仍留在 To-do List，不會加入時間軸。
- 「安排時間／改時間」只要求輸入開始時間，並在任務指定日期（若未指定則使用目前日期）建立時間軸安排。
- 已安排任務修改日期時，會先取消原時間軸區塊，再留在指定日期的 To-do List。


## v1.15 日期選項及 To-do 優先排序
- 新增任務的日期選項限制為無日期／今日／明天。
- 任務卡片的「安排日期」同樣只提供無日期／今日／明天；只改日期，不會安排時間。
- 每日 To-do List 及任務池按必須做（粉紅）→應該做（黃）→可以做（綠）排序，同組維持建立先後。
