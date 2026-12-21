# Devpost submission text (copy each block into the matching field)

## Project name (max 60)

Heat Bell

## Elevator pitch (max 200)

Pick any school on Earth. Heat Bell reads the forecast and air quality and tells staff what to change today: move PE, keep recess indoors, shorten the day, in the families' language.

## About the project (Markdown)

## Inspiration

In April 2024 Bangladesh closed every school, about 33 million students, during a heatwave. The trigger was a single air-temperature number (42 °C). That rule is blunt in both directions: a hot, humid, sunny day at 38 °C can be more dangerous for a child running outside than a dry 42 °C day, and closing for a week costs children far more than moving PE to 8 am would have. UNICEF counted at least 242 million students whose schooling was disrupted by climate extremes in 2024, and the World Bank puts the number hit since 2022 at about 400 million. Most schools have no tool that answers the practical question a head teacher faces at 6 am: *what should we change today?*

## What it does

Heat Bell takes any school in the world (search a town, or open one of the demo schools), pulls the hourly forecast and air quality, and turns them into concrete school-day actions:

- **Heat stress per hour:** heat index plus an estimated wet-bulb globe temperature (WBGT) in shade and in sun, and the US AQI, each mapped to levels 0 to 4 (Low to Extreme).
- **Actions per outdoor period:** for each PE lesson or recess it suggests the nearest safer slot, indoors, shortened, or (for extreme heat in classrooms without cooling) considering closure. Every action has a *why* that quotes the numbers, such as "Air quality index 168 at 10:00 is high (limit 151)".
- **Local-language notices:** English, Bengali, Hindi, Spanish, Tagalog and Swahili, built from fixed templates so times and numbers are copied, never re-written. There is a printable version for the noticeboard.
- **District risk map:** every demo school coloured by today's level, ranked most at risk first.
- **Historical replay:** the Dhaka heatwave of April 2024 from archived data. All five days are at least High risk, yet the single 42 °C rule never fires on our data (peak about 40.4 °C). Heat Bell warns on every one.
- **What-if timing:** slide a lesson to another slot and watch the level change, or ask for the best slot of the day.
- **Printable week plan:** five days of outdoor slots at their best in-school time, plus a notice to send home in the chosen language.
- **My schools and heat log:** saved in the browser with no account, ranked worst first with a five-day outlook; a log of what the school did on each hot day, exportable as CSV.
- **Works offline:** installable as a PWA; the last forecast per school is kept on the device and shown, clearly marked as saved, when there is no signal.
- **JSON API:** `/api/forecast?school=dhaka-mirpur` or `?lat=..&lon=..&cc=BD`.

## How we built it

Next.js 16 (App Router) with React 19 and TypeScript. All the logic lives in a pure, tested core (`src/lib/heat`); the only network code is one Open-Meteo client. The heat index uses the NWS Rothfusz regression, wet-bulb temperature is solved from the psychrometer equation, shade (indoor) WBGT is 0.7 x wet bulb + 0.3 x air temperature, and outdoor WBGT is a TypeScript port of the Liljegren model tested against ECMWF thermofeel. Thresholds are data files with their sources, grouped into country packs. Vitest covers 107 tests, including a replay test on real archived Dhaka weather and air quality. The map is Leaflet on OpenStreetMap tiles. Deployed on Vercel.

**Design rule:** no language model is in the runtime path. Advice comes from plain functions and notices from fixed templates, so the same input always gives the same output and a model can never change a number or a time in a message sent to parents.

## Challenges

- An early wet-bulb approximation overshot at 40 °C. A test caught it and we replaced it with an exact psychrometric solver.
- Outdoor WBGT needs solar radiation and wind. We first used our own sun heuristic, then ported the Liljegren (2008) model to TypeScript and checked it against the ECMWF thermofeel reference within 0.05 °C. The one gap: forecast radiation is hourly and the direct-beam share is derived, so outdoor figures are labelled modelled, not measured.
- Making translations safe: templates keep numbers out of the translator's hands.

## Honest limits

- Thresholds come from adult occupational and sport-medicine guidance, not child-specific studies.
- Non-English notices are machine drafts and have not yet been reviewed by native speakers.
- Demo schools use district-centre coordinates and assumed timetables; searched places use an assumed school day.
- It is a decision aid for school staff, not an official or medical warning.

## What we learned

A schedule change is often a better answer than a closure, and the useful part of a heat tool is not the number but the specific action and the reason attached to it.

## How AI was used

Claude (Anthropic) via Claude Code wrote most of the code under our direction, including planning, the app, the physics functions and the tests. We chose the problem and scope. Physics is checked by tests against reference values. AI is not in the runtime path. Full details are in `AI_USE.md` in the repository.

## What's next

more country rule packs (Philippines, Kenya), a Telegram/WhatsApp bot and SMS for schools without smartphones, importing real school locations, and native-speaker review of every translation.

Data: weather and air quality by Open-Meteo.com (CC BY 4.0). Map tiles (c) OpenStreetMap contributors.

## Built with (tags)

Next.js, React, TypeScript, Vercel, Open-Meteo, Leaflet, OpenStreetMap, Vitest, Node.js, Claude Code

## Try it out links

- Live app: https://heat-bell.vercel.app
- Code: https://github.com/imredavid64-glitch/Heat-Bell

## Video demo (2 to 3 minutes)

Rendered: `video/out/heat-bell-demo.mp4` (2:18, 1080p, Edge neural voice). The division is shown on screen, not spoken, so put "Middle and High School division" in the video description. Upload it to YouTube or Vimeo and paste the link here and on Devpost. Rebuild with `cd video && npm run narrate && npm run ambient && npm run render`. See `docs/DEMO_SCRIPT.md`.
