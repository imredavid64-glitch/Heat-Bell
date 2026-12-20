# Heat Bell - Cosmo Hacks 2026 plan

Deadline: **Mon Jan 18 2027, 4:00 PM CST**. Started Sat Dec 19 2026. About 30 days.
Open questions for the team: size, skills, division (Middle/High School vs College+). Plan assumes 1-3 builders on TypeScript and is division-agnostic.

## 1. What wins (from the rubric and the field)

- 100 base points = Creativity, Functionality, Technical implementation, Impact and theme fit, Presentation (20 each).
- **Workshop bonus is up to +27 points** (9 workshops x 3, one form per team, recordings + short takeaway allowed). Nearly free. Attend or watch all 9.
- ~3,500 registrants; judges are mostly industry engineers. They reward a working demo, sound engineering and a clear problem, and they notice a thin ChatGPT wrapper. Heat Bell's core is deterministic science + real data, with the LLM kept to wording and translation.
- Disqualifiers: no division stated at the start of the video, no public repo, work not done in the window, no Discord/division/country on Devpost.

## 2. The problem

Extreme heat and bad air close or cripple schools, and the people deciding (principals, district officers, parents) have no school-level, hour-by-hour guidance. Decisions are made by one headline temperature, a ministry announcement, or guesswork.

Evidence (all fetched via LangSearch, keep URLs in the README):
- UNICEF (Jan 2025): at least **242M students in 85 countries** had schooling disrupted by extreme climate events in 2024; heatwaves were the main cause in Bangladesh, the Philippines and Cambodia; 1 in 7 students affected.
- World Bank (Sep 2024): ~400M students hit by climate-related closures since 2022; adaptation costs are under $20 per student.
- Bangladesh Apr 2024 (Reuters via bizinsider.org / easterneye.biz): all primary schools shut, then 27 of 64 districts including Dhaka. The education minister's rule was a **single number: "if a district exceeds 42 C, close"**. That one number ignores humidity, hour of day, sun exposure, school type and air quality, and it applies to a whole district. That is the gap Heat Bell fills.
- Texas now regulates school outdoor activity by **WBGT bands** (below 82 F no change, 82+ adjust, 87+ restrict, 89.1+ further limits; kbtx.com 2026-07-31). Rich systems have this. Most schools in the world do not.

Competitor check (4 searches, not exhaustive): found US snow-day notification platforms (intellivizz, SchoolCues) and "closure probability" calculators (calculatorgek). Found **no** tool giving per-school, per-hour heat + air-quality activity guidance for low- and middle-income countries. State it as "none found", never "none exist".

## 3. Product

One sentence: **Pick any school on Earth and Heat Bell tells the principal, in their language, which hours tomorrow are safe, what to move indoors, and whether to shorten or close.**

MVP (must be solid by Jan 5):
1. Search a place or drop a pin -> add a school (name, lat/lon, level: primary/secondary, schedule, outdoor periods, rooms have fans/AC yes/no).
2. Pull hourly forecast (Open-Meteo) + air quality (Open-Meteo air-quality) for school hours.
3. **Risk engine** (pure code, unit-tested): per hour compute heat index, estimated WBGT (shade and sun), US AQI -> risk level (Green/Yellow/Orange/Red/Purple) with the rule that triggered it.
4. **Recommendation**: concrete actions per period ("move PE and assembly before 09:30", "indoor recess 11:00-14:00", "water breaks every 20 min", "consider shortening the day to 12:30", "classrooms without fans: dismissal advised at 13:00"). Template-generated, so it is reproducible.
5. **Alert text** in the local language (LLM translates the validated recommendation, never invents numbers), shareable as copy-paste, Telegram message, and a printable notice for the school gate.
6. **District map**: every registered school coloured by tomorrow's peak risk, filter by country/district, "which schools should be told first".
7. **Replay mode**: choose a real past heatwave day (Dhaka 28 Apr 2024, Manila Apr 2024, Nairobi, Delhi) from the Open-Meteo archive and see what Heat Bell would have said, next to what actually happened (the "42 C rule" vs hour-by-hour).

Stretch (only after MVP is demoable): Telegram bot (subscribe to a school, daily 18:00 alert), WhatsApp via Twilio sandbox, Liljegren-style WBGT instead of the heuristic sun term, OSM school import via Overpass, per-country rule packs (ministry thresholds), SMS for feature phones, offline-friendly PWA, accuracy backtest vs. station data.

Not doing: indoor sensors, accounts/auth, payments, a native app.

## 4. Science (the part judges can interrogate)

All thresholds live in `src/lib/heat/rules/*.ts` as data with a source URL in a comment. **The LLM never chooses or changes a number.**

- Heat index: NWS Rothfusz regression (with low-humidity and high-humidity adjustments). NWS bands: Caution 80-90 F, Extreme caution 90-103 F, Danger 103-124 F, Extreme danger 125 F+. These bands assume shade and light activity.
- WBGT estimate: shade `WBGT = 0.7*Tw + 0.3*Ta` with Tw from a psychrometer-equation solver (the BoM simplified formula overestimated; Stull fit overshot ~1 C at 40 C/40 %). It is a **shade** estimate. For sun we add a documented solar adjustment from shortwave radiation and wind. Mark clearly in the UI as "estimated WBGT". The exact adjustment constants must be calibrated against Liljegren on a handful of cases (stretch: implement full Liljegren) and any constant that is just a judgement call gets labelled as such.
- WBGT activity bands (default pack, from the Texas UIL/TEA school rule, kbtx.com 2026-07-31): <82 F (27.8 C) normal; 82-87 F (27.8-30.6 C) modify, more water breaks; 87-89.1 F (30.6-31.7 C) restrict outdoor time/intensity; >=89.1 F (31.7 C) minimal outdoor activity. Children are more heat-vulnerable than adults, so the **recess/PE** guidance is stricter than the football-practice guidance (checked against the peacefulplaygrounds.com recess piece; refine with a pediatric source before launch).
- Air quality: US AQI bands as used by EPA's school flag program (Orange 101-150: shorten/lower-intensity outdoor activity, asthma students stay in; Red 151+: indoor only). Sources: gasp-pgh.org school flag text, smogreport.com parent thresholds.
- Country rule packs: Bangladesh pack keeps the ministry's 42 C district trigger as a *reference line* and shows when Heat Bell would have acted earlier or later.
- Known limits to state on a slide: forecast grid is ~2-11 km, not the schoolyard; an urban-heat-island or tin-roof classroom can be hotter; this is decision support, not a substitute for the ministry or a doctor.

## 5. Architecture

```
Next.js (App Router) + TypeScript, deployed on Deployxa/Vercel
  /                      landing + live demo (pre-seeded schools in Dhaka, Manila, Nairobi)
  /school/[id]           hourly risk timeline, recommendation, alert text, replay toggle
  /map                   district map (Leaflet + OSM tiles), risk-coloured schools
  /api/forecast          server route: Open-Meteo forecast + AQ (cached 30 min, retries)
  /api/geocode           Open-Meteo geocoding proxy
  /api/alert             translate validated recommendation (LLM, optional, templates fallback)
  /api/telegram          webhook (stretch)

src/lib/heat/            PURE functions, 100% unit tested, no network
  physics.ts             vapour pressure, heat index, WBGT estimate
  rules/                 default pack + bangladesh/ph/kenya packs (data + sources)
  risk.ts                hourly series -> risk per hour + triggered rule
  recommend.ts           risk timeline + school profile -> actions (typed)
src/lib/data/            open-meteo client (forecast, archive, air quality) + fixtures
src/lib/i18n/            template strings en/bn/tl/sw/hi/es + LLM translate with glossary check
tests/                   vitest: physics vs published reference values, rules, recommend, replay fixtures
```

Principles: network only at the edges; every recommendation carries `why` (the rule + numbers + source) so the UI can show "why?"; fixtures of real API responses committed so the demo and tests work offline; graceful degradation (no AQ data -> heat only, no LLM key -> English templates).

Data licensing: Open-Meteo free API is **non-commercial, CC BY 4.0 attribution, ~10,000 calls/day** (open-meteo.com/en/terms). Fine for a hackathon and an open-source project; cache aggressively; add attribution in the footer; mention the paid tier as the path to production.

## 6. Risks and mitigations

- Heat-stress accuracy: shade-only WBGT underestimates in sun. Mitigation: solar adjustment, label as estimate, validate on archive days, show confidence, never claim medical-grade.
- Thresholds are judgement-sensitive. Mitigation: rule packs are data, sourced, editable by the school or ministry; ask for domain feedback in Discord.
- School location data: Overpass returned an empty reply during testing. Mitigation: seed schools manually (real, named, from public sources) and let users drop a pin; OSM import is stretch, mirror endpoints as fallback.
- Translation quality for bn/tl/sw/hi. Mitigation: only translate fixed template sentences with a glossary; show English alongside; label "machine translated, please review".
- Scope creep: MVP bullets 1-7 first, Telegram last.
- Open-Meteo rate limits: cache, one call per school-day, batch coordinates.

## 7. Rubric-targeted tactics

- Creativity: replay mode that contrasts "one number, whole district" with hour-by-hour per-school decisions.
- Functionality: real live data, any school in the world, works with no login. Deployed URL tested from a fresh browser.
- Technical: pure tested core, sourced rule packs, fixtures, CI, backtest table (days Heat Bell would have flagged vs. closures that happened).
- Impact/fit: 242M-student number, school-community focus (principals, parents, district officers), free and open source, multi-language.
- Presentation: map turning red, a printable gate notice, one clean story: Dhaka, Apr 28 2024.

## 8. Schedule (CST)

| Dates | Goal |
|---|---|
| Dec 19-20 | Register on Devpost, join Discord, set division + country. Attend/record Formaloo, ProtoFlow, Momen, Building with AI (and the rest). Repo scaffold, first commits. **Physics + rules + tests.** |
| Dec 21-24 | Open-Meteo client + fixtures. Risk engine over a day. Recommendation engine. Seed schools. |
| Dec 25-31 | School page UI (timeline, why-panel), alert text, deploy a skeleton. |
| Jan 1-5 | Map dashboard, country packs, replay mode with 4 historical days. |
| Jan 6-10 | Translations, printable notice, Telegram bot (stretch), accuracy/backtest table. Mobile polish. |
| Jan 11-14 | Feature freeze Jan 12. Bug bash, accessibility, README + architecture diagram, record video (state division first). |
| Jan 15-17 | Devpost write-up, screenshots, final cut, workshop forms, fresh-browser test of the live URL. |
| **Jan 18** | **Submit by 12:00 PM CST. Do not wait for 4 PM.** Workshop attendance forms + Thunderstrike takeaway due by 4 PM. |

Commit daily with real messages. Record in `AI_USE.md` how AI tools were used.

## 9. Demo video (2:30 target)

0:00 Say division and team: "Cosmo Hacks 2026, [division] division."
0:10 Problem: April 2024, Bangladesh closes thousands of schools on one number (42 C). 242M students lost school days to climate in 2024.
0:35 Live: Dhaka replay 28 Apr 2024. Heat Bell shows 09:00 fine, 10:00 move PE, 11:00-15:00 indoor, shorten day; district map goes red school by school.
1:25 Switch to Manila and Nairobi (real schools), language switches, printable gate notice, Telegram alert.
1:55 How it works: deterministic science core, sourced rules, LLM only translates, tests, fixtures. Show a "why" panel.
2:15 Impact + what is next (ministry packs, SMS, Giga school data).
2:25 Thanks, repo URL, live URL.

## 10. Submission checklist

- [ ] Devpost registered; division + country set; Discord joined
- [ ] Public GitHub repo, daily commits, README (problem, sources, demo link, setup, architecture, AI use, limits)
- [ ] Live demo URL works logged-out
- [ ] 2-3 min video, division stated in the first seconds
- [ ] Prior work disclosed (none)
- [ ] Workshop attendance form submitted (all 9, takeaways for recordings) before Jan 18 4 PM
- [ ] Sponsor tracks selected only where genuinely used
- [ ] Open-Meteo attribution in the footer
- [ ] Secrets not in repo (`.env.local` is gitignored)

## 11. Workshop bonus tracker (3 pts each)

Dec 19: Formaloo 2 PM, ProtoFlow 6 PM, Momen 9 PM. Dec 20: Defold 10:30 AM, GradBuddy 12:30 PM, IMC FRC 4191 2:30 PM, Building with AI 4 PM, Doriax 6 PM. Jan 18: Thunderstrike 10:30 AM.
