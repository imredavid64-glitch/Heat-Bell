# Cosmo Hacks 2026 (note: "Cosmo", not "Cosmos")

Online student hackathon, https://www.cosmohacks.com, Devpost: https://cosmohacks.devpost.com
Theme: **Tech for Student & Community Life**. Build window Dec 19 2026 10:00 AM to **Jan 18 2027 4:00 PM CST (UTC-6)**.
Project: **Heat Bell**, school-day heat and air-quality decisions for any school worldwide (Next.js + TypeScript, pure tested core in `src/lib/heat`). Full plan, scoring, schedule and checklist: `PLAN.md`.
Rules of the codebase: thresholds are sourced data, never invented; the LLM only words and translates validated output, it never picks numbers.

## Hard rules for anything we build
- Public GitHub repo with real commit history. Build during the event only; disclose any prior work.
- Demo video 2-3 min. **First thing said: our division** (Middle/High School or College/University), or the entry is prize-ineligible.
- Be able to explain every piece of AI-written code and say how AI was used.
- Rubric is 5 x 20: Creativity, Functionality, Technical implementation, Impact and theme fit, Presentation. Plus 3 bonus points per workshop attended.

## Web search

1. Use LangSearch first:
   - the `langsearch` MCP server's `web_search` tool, if it is connected; otherwise
   - `node tools/langsearch.mjs "query" [--count N] [--fresh oneWeek] [--text 3000] [--include d1,d2]`
     (retries network errors itself; an occasional "fetch failed" after 4 tries means just run it again).
2. If LangSearch fails or returns nothing useful, fall back to the built-in `WebSearch` / `WebFetch`.
3. Keep source URLs from results and cite them.

The key is `LANGSEARCH_API_KEY` (env var or `.env.local`). Never commit it or echo it into the transcript.
