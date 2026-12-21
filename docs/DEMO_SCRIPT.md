# Demo video script (target 2:30, hard limit 3:00)

**The submitted video is generated with Remotion** (`video/`): real screenshots of the live app, offline TTS narration, captions. The text of every scene is in `video/src/script.json`.

Re-render: `cd video && npm i && npm run capture && npm run narrate && npm run render` (output `video/out/heat-bell-demo.mp4`).

**WARNING: the division is currently not spoken.** The narration opens on "This is Heat Bell." and the division shows only as an on-screen badge. The official home page (cosmohacks.com) says: "State your division at the start of your demo video. Projects that omit this are ineligible for prizes." Add one short spoken line at the very start before submitting (e.g. "Hi, this is Heat Bell, our Middle and High School entry."), by editing the intro narration in `video/src/script.json` and re-running narrate and render, or by recording over the MP4.

| Time | Screen | Say |
|---|---|---|
| 0:00 | Home page | "This is Heat Bell." (division badge on screen) |
| 0:10 | Replay page, summary table | "In April 2024 Bangladesh closed every school, about 33 million students, on one rule: 42 degrees. On our archived data that rule never fired. But all five days were High risk." |
| 0:35 | Replay, focus day (29 April) | "Heat Bell computes heat index and wet-bulb globe temperature hour by hour, so it sees humid, sunny days that a single temperature misses." |
| 0:55 | Search: type a town, open it | "Any town in the world works. It reads the forecast and air quality and assumes a normal school day, shown on the page." |
| 1:15 | School page, actions list | "For each PE lesson and recess it suggests a change, and every action says why, with the numbers. Here: PE has no safe slot, because air quality is 168 against a limit of 151." |
| 1:40 | Language switcher: Bengali, then Hindi | "Notices come in six languages from fixed templates, so numbers and times are copied, never re-written. They are machine drafts, and we say so in the app." |
| 1:55 | Print button | "And a printable notice for the noticeboard." |
| 2:05 | Map page | "A district office sees every school at once, ranked most at risk first." |
| 2:20 | About page / GitHub | "No AI model runs at runtime: the same inputs always give the same advice. Claude Code wrote most of the code under our direction, and 78 tests cover the physics and the replay. Thank you." |

Check before recording: warm the pages first (first load of a school can take about 10 s), pick a day that shows a non-trivial result.
