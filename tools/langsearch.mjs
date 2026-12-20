#!/usr/bin/env node
// LangSearch web search from the shell. Fallback for when the built-in WebSearch tool fails.
// Usage: node tools/langsearch.mjs "query" [--count 5] [--fresh oneWeek] [--text 3000]
//                                           [--include a.com,b.org] [--exclude c.com]
// Key: LANGSEARCH_API_KEY env var, or a line LANGSEARCH_API_KEY=... in ./.env.local
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function loadKey() {
  if (process.env.LANGSEARCH_API_KEY) return process.env.LANGSEARCH_API_KEY.trim();
  try {
    const env = readFileSync(join(root, ".env.local"), "utf8");
    const m = env.match(/^\s*LANGSEARCH_API_KEY\s*=\s*["']?([^"'\r\n]+)["']?\s*$/m);
    if (m) return m[1].trim();
  } catch {}
  return "";
}

const args = process.argv.slice(2);
const opts = { count: 5 };
const words = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--count") opts.count = Number(args[++i]);
  else if (a === "--fresh") opts.freshness = args[++i];
  else if (a === "--text") opts.text = Number(args[++i]);
  else if (a === "--include") opts.includeDomains = args[++i].split(",");
  else if (a === "--exclude") opts.excludeDomains = args[++i].split(",");
  else words.push(a);
}
const query = words.join(" ").trim();
if (!query) {
  console.error('usage: node tools/langsearch.mjs "query" [--count N] [--fresh oneDay|oneWeek|oneMonth|oneYear] [--text MAXCHARS] [--include d1,d2] [--exclude d1,d2]');
  process.exit(2);
}

const key = loadKey();
if (!key) {
  console.error("LANGSEARCH_API_KEY is not set (env var or .env.local). Get a free key at https://langsearch.com/dashboard");
  process.exit(3);
}

const body = { query, count: opts.count };
if (opts.freshness) body.freshness = opts.freshness;
if (opts.includeDomains) body.includeDomains = opts.includeDomains;
if (opts.excludeDomains) body.excludeDomains = opts.excludeDomains;
if (opts.text) body.contents = { text: { max_characters: opts.text } };

// No process.exit() after fetch: on Windows it can trip a libuv assertion while sockets close.
async function main() {
  let payload;
  // Network-level failures ("fetch failed") are intermittent here, so retry a few times.
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch("https://api.langsearch.com/v1/web-search", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      payload = await res.json();
      break;
    } catch (e) {
      const cause = e.cause ? ` (${e.cause.code ?? e.cause.message})` : "";
      const retryable = !/^HTTP 4(?!29)/.test(e.message);
      if (attempt >= 4 || !retryable) {
        console.error(`LangSearch request failed: ${e.message}${cause}`);
        process.exitCode = 1;
        return;
      }
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  if (String(payload.code) !== "200") {
    console.error(`LangSearch error: ${payload.message ?? "unknown"}${payload.log_id ? ` (log_id ${payload.log_id})` : ""}`);
    process.exitCode = 1;
    return;
  }

  const pages = payload.data?.webPages?.value ?? [];
  if (!pages.length) console.log("(no results)");
  pages.forEach((p, i) => {
    console.log(`${i + 1}. ${p.name ?? "(untitled)"}${p.datePublished ? `  [${p.datePublished}]` : ""}`);
    console.log(`   ${p.url}`);
    const text = (p.text ?? p.snippet ?? "").trim();
    if (text) console.log(`   ${text.replace(/\s+/g, " ")}`);
  });
}
await main();
