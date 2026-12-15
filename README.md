# My Time 2.4

My Time 2.4 is a local-only daily planner PWA, rebuilt from the supplied My Time 2.3 source.

## 2.4 timeline update
- Fixed activities longer than 60 minutes are visually compressed using a shared transformed time scale.
- Fixed-event cards, hourly labels, available drop slots, and subsequent events use the same coordinate mapping.
- The timeline keeps only the start-hour and end-hour labels around a compressed fixed activity; intermediate hour labels are omitted.
- Full real start/end times and duration remain inside the fixed-event card.
- Ordinary task cards retain duration-proportional positioning on the same scale. A 30-minute task occupies half of a normal hourly interval.
- The visual hourly interval is taller (120px) to make shorter task cards easier to read.
- The actual task and fixed-event times, 15-minute placement increments, overlap checks, and local data key are unchanged.

## Data safety
The app continues to use the existing `mytime_v1` localStorage key. Do not clear browser site data. Export a JSON backup before replacing deployed files.

## Deploy
Extract the ZIP and upload the six files to the root of the GitHub Pages repository, replacing the previous versions. Keep existing local browser data; do not clear site data.

## Files
- index.html
- app.js
- icon.svg
- manifest.webmanifest
- sw.js
- README.md
