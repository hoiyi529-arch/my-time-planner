# My Time 2.1

My Time 2.1 is based on the uploaded My Time 2.0 project. It retains the existing local data model and `localStorage` key `mytime_v1`.

## 2.1 updates
- Fixed periods such as sleep, work and commute are displayed as compact markers rather than large blocks filling their full duration.
- Added completion checkboxes to To-do cards in the Time Axis page. Completing a task removes its scheduled block and updates the completed-task record using the existing completion logic.
- Clarified sleep planning inputs: the wake time belongs to the selected date (for example, today's already-completed morning wake time); tomorrow's wake time is entered after switching to tomorrow.
- Improved vertical touch scrolling in the timeline panel so the full 00:00–24:00 range can be reached on mobile.
- Fixed CSS accidentally placed after the closing HTML tag, which caused CSS source text to appear at the bottom of the page.

## Data safety
- Existing `mytime_v1` local data key and task/day/roster structure are retained.
- Do not clear browser site data. Export a JSON backup before deployment as an additional precaution.

## Deploy
Upload the six files in this ZIP to the root of the existing GitHub Pages repository, replacing files with the same names. After deployment, reopen the website. The service worker cache name has been updated for 2.1.

## Verification limits
JavaScript syntax, ZIP integrity and source structure are checked for this package. Physical Samsung-device touch and drag behavior still requires testing on the user's device.
