# How AI was used

Claude (Anthropic) via Claude Code wrote most of this code under the team's direction, including the planning, the
Next.js app, the physics functions and the tests.

What the team directed:

- Choosing the problem and the scope.

How the AI-written parts are checked:

- Thresholds: each value in `src/lib/heat/rules/` is meant to come from a cited source (see the `sources` field and the About page). The team should re-verify these against the sources before submission.
- Physics: heat index (NWS Rothfusz) and wet-bulb (psychrometer equation) are tested against reference values. An earlier wet-bulb fit overshot at 40 °C and was replaced after a test caught it.
- Outdoor WBGT is a port of the Liljegren (2008) model. The port was cross-checked numerically against the ECMWF thermofeel reference implementation (golden values in `tests/liljegren.test.ts`), which caught one real divergence (a stability-class fallback). The old heuristic remains only as a labelled fallback.
- Week planner (`src/lib/weekplan.ts`) is a pure function over the same what-if assessment as the day view, so its advice cannot disagree with it; it is unit tested. The offline service worker (`public/sw.js`) only caches pages and the last forecast per school; it never invents data, and saved forecasts are labelled as saved.
- Replay test: uses real archived Dhaka weather and air quality (April 2024) and asserts the claims made on the replay page.

AI is not in the runtime path. Advice comes from plain functions, and notices come from fixed templates, so the same
input always gives the same output and numbers cannot be altered by a model.

Non-English templates were drafted by AI and are not yet reviewed by native speakers. This is stated in the app.
