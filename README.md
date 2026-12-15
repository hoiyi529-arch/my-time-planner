# My Time 2.3

My Time 2.3 is a local-only daily planner PWA.

## Files
- index.html
- app.js
- sw.js
- manifest.webmanifest
- icon.svg

## Data safety
The app continues to use the existing `mytime_v1` localStorage key. On first launch it keeps a one-time raw backup in `mytime_v2_migration_backup`. Do not clear Chrome site data. Export a JSON backup before replacing the deployed files.

## Main 2.0 changes
- Daily date and weekday have their own row; the Arrange Time button is on the next row.
- Shift badge is shown immediately beside the Today Shift label.
- Duplicate Arrange Time card removed from Daily.
- Daily To-do is compact and grouped Must / Should / Could.
- Schedule page uses a sticky left To-do panel and independently scrollable timeline.
- Sleep is a planning window only: planned wake time starts the day and planned bedtime ends it. Actual sleep logs are not displayed or used. Existing actual sleep data is preserved in local storage.
- Fixed bottom navigation remains visible across pages and accounts for mobile safe-area inset.
- Automatic task reflow removed; overlapping placements are rejected.

## Deploy
Upload the extracted files to the root of the GitHub Pages repository. Keep the existing local browser data; do not clear site data.

## 2.3 change
- Fixed schedule blocks use a compact 58px visual height and a single timeline row; their displayed start/end times and duration remain unchanged. Task blocks retain duration-proportional height.


## 2.3 change
- Compresses fixed timeline activities longer than 60 minutes into a compact visual row and labels their start/end hours. Actual times and scheduling calculations remain unchanged.


## 2.4 change
- Fixed activities longer than 60 minutes use proportional visual compression while preserving exact start/end positions on the 15-minute timeline. Only fixed-activity start/end labels are shown inside compressed spans.
- Restores exact placement for adjacent fixed activities such as post-work commute; free intervals remain available for task scheduling.
- Task blocks and localStorage schema are unchanged.
