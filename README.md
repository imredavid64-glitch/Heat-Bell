# Heat Bell

**Will it be too hot, or the air too dirty, for school today? And what should the school change?**

Heat Bell takes any school in the world, reads the hourly forecast and air quality, computes the heat stress children
will actually feel, and turns it into concrete school-day actions: move PE earlier, keep recess indoors, shorten the
day, or consider closing. Notices are written in the families' language, and every action shows the numbers behind it.

Built for Cosmo Hacks 2026 (theme: Tech for Student & Community Life).

## Why

- UNICEF counted at least 242 million students whose schooling was disrupted by climate extremes in 2024 (UNICEF, Jan 2025).
- In April 2024 Bangladesh closed schools nationwide, about 33 million students, on a rule keyed to one air temperature (42 °C).
  Hot, humid, sunny days below that number are still dangerous outdoors, and closure is a blunt tool when a schedule change would do.
- Wet-bulb globe temperature (WBGT) is the standard for managing sport in heat, but most schools have no tool for it.

## Features

- Search any town (geocoded) or open a demo school. Five-day outlook, one tab per day.
- Heat index, estimated shade and sun WBGT, and AQI for every hour, mapped to levels 0 to 4.
- Actions per outdoor period with a `why` that quotes the numbers.
- Notices in English, Bengali, Hindi, Spanish, Tagalog and Swahili, from fixed templates (numbers and times are copied, never rewritten).
- Printable notice for the noticeboard.
- **Printable week plan** (/week): five days of each school day's outdoor slots, scheduled at their best in-school time, plus a notice to send home in the chosen language.
- District risk map of the demo schools.
- Replay of the Bangladesh heatwave of April 2024 from archived data, showing days where the single 42 °C rule stays silent but Heat Bell warns.
- **Build a school day** (/build): set location, hours, cooling and your own outdoor periods; the result has a shareable link, no account.
- **What-if timing**: slide PE or recess to another slot and see the level change, or get the best slot of the day.
- **My schools** (/my): saved in your browser (localStorage), sorted by today's risk, with a fleet summary, a 5-day risk strip and a calmest-day hint per school, optional browser alerts, export/import as JSON.
- **Heat log** (/log): write down what the school did on a hot day (PE moved, recess indoors, closure) with the level shown at the time; CSV export with spreadsheet-formula protection, JSON backup and restore. Browser only, no student data.
- **Language memory**: the alert language you pick is remembered and used on every school page.
- **Daily checklist** per school, remembered per day in the browser.
- **Heat illness guide** (/guide) with NHS and CDC/NIOSH sources.
- Fire theme with light, dark and system modes; installable as a PWA.
- JSON endpoint: `/api/forecast?school=dhaka-mirpur` or `?lat=..&lon=..&cc=BD`.

## Run it

```
npm install
npm run dev        # http://localhost:3000
npx vitest run     # 107 tests
npx tsc --noEmit
```

Live: https://heat-bell.vercel.app

No API keys needed. Data: Open-Meteo (forecast, archive, air quality, geocoding).

## Tech stack

- **App:** Next.js 16 (App Router), React 19, TypeScript (strict), deployed on Vercel. No database, no accounts; saved schools, logs and checklists live in the browser (localStorage).
- **Data:** Open-Meteo forecast, archive, air-quality (US AQI) and geocoding APIs, no key. Cached server-side for 30 min (forecast) or 24 h (archive, geocoding).
- **Physics (pure TypeScript):** NWS Rothfusz heat index, wet bulb solved from the psychrometer equation, shade WBGT = 0.7 Tw + 0.3 Ta, outdoor WBGT by a port of the Liljegren (2008) model (checked against ECMWF thermofeel).
- **Rules:** thresholds are data files with sources, in a default pack plus country packs.
- **UI:** Leaflet on OpenStreetMap tiles, a hand-written service worker for offline use (PWA), CSS custom properties for the light/dark fire theme, fixed i18n templates in 6 languages.
- **Tests:** Vitest (107), including a replay of the April 2024 Dhaka heatwave from archived data.
- **Demo video (`video/`):** Remotion 4 (React) rendering, Puppeteer screenshots of the live app, Microsoft Edge neural TTS via `msedge-tts` for narration and word timings, generated audio.
- **AI assistance:** Claude Code, under the team's direction; see `AI_USE.md`.

## Layout

- `src/lib/heat/`: pure, tested core (physics, risk levels, recommendations, rule packs with sourced thresholds).
- `src/lib/data/openmeteo.ts`: the only network code.
- `src/lib/i18n/alerts.ts`: template-based notices.
- `src/app/`: Next.js App Router pages.
- `public/sw.js`: offline service worker.
- `video/`: the demo video as code (`npm run capture`, `narrate`, `ambient`, `render`).
- `tests/`: Vitest, including a replay test on real archived Dhaka data.

## Design rules

- Thresholds are sourced data in rule packs. No language model ever chooses a number, and no model is in the runtime path.
- Every action carries a `why` string quoting the inputs, so staff can check the reasoning.
- Colour is never the only signal: levels also have text labels.

## Known gaps (honest list)

- Outdoor WBGT uses the Liljegren (2008) model fed by hourly forecast radiation, not a measured globe. Open-Meteo gives hourly mean radiation and 10 m wind, so the direct-beam share and the 2 m wind are derived (Erbs et al. 1982; Pasquill-Gifford power law). Values are labelled modelled, not measured. A simpler heuristic runs only when the solver cannot.
- Thresholds come from adult occupational and sport-medicine guidance; there is no child-specific source yet.
- Non-English templates are machine drafts and have not been reviewed by native speakers.
- Demo schools use district-centre coordinates and assumed timetables; searched places use an assumed school day.
- The 42 °C Bangladesh figure is shown as a reference from press reports, not a verified official rule.
- Forecast and reanalysis values can be a degree or two off station readings.

## Credits

Weather and air quality by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0, non-commercial). Map tiles © OpenStreetMap contributors.
Libraries: Next.js, React, Leaflet, Vitest, Remotion, Puppeteer, msedge-tts (all open source). Physics references: NWS heat index, Liljegren et al. 2008, ECMWF thermofeel (used only to check our port).
All work was done during the Cosmo Hacks 2026 window; there is no prior work.
See `AI_USE.md` for how AI was used.
