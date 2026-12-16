/**
 * Write lib/tour-lastmod.json: one date per tour per locale, taken from git
 * blame on the lines of that tour's own records.
 *
 * WHY (2026-12-16). app/sitemap.ts gave every tour page in every language one
 * hard-coded date, CATALOGUE_LASTMOD (2026-11-20). Tours changed after it, in
 * six languages (the Erg Chegaga rewrite on 10 Dec, the Ouzoud boat fix on
 * 16 Dec, the Toubkal 2-day FAQs), and the sitemap told Google nothing had
 * moved. Only IndexNow and the Indexing API announced those edits. Same fault,
 * and same fix, as lib/blog-lastmod.json (scripts/build-blog-lastmod.mjs).
 *
 * A locale page shows the English record (prices, images, itinerary data)
 * merged with that locale's overlay in lib/tours.<lang>.ts and its
 * includes/excludes in lib/tour-includes.<lang>.ts. So the date of
 * `de:<slug>` is the newest of those three records; `en:<slug>` is the English
 * record alone.
 *
 * Shallow clones keep the committed file (Vercel clones 10 commits). Lines not
 * committed yet count as now. Runs as part of `prebuild`.
 *
 * usage: node scripts/build-tour-lastmod.mjs
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "lib", "tour-lastmod.json");
const LOCALES = ["fr", "es", "de", "it", "ar"];
const git = (args) =>
  execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], maxBuffer: 1 << 28 });

try {
  if (git(["rev-parse", "--is-shallow-repository"]).trim() === "true") {
    console.log("tour-lastmod: shallow clone, keeping the committed lib/tour-lastmod.json");
    process.exit(0);
  }
} catch {
  console.log("tour-lastmod: not a git repo, keeping lib/tour-lastmod.json");
  process.exit(0);
}

/** Per-line commit times of a file (seconds); uncommitted lines count as now. */
function blameTimes(rel) {
  const times = [];
  let current = 0;
  for (const l of git(["blame", "--line-porcelain", "--", rel]).split("\n")) {
    if (/^[0-9a-f]{40} /.test(l)) current = /^0{40} /.test(l) ? -1 : 0;
    else if (l.startsWith("committer-time ") && current !== -1) current = Number(l.slice(15));
    else if (l.startsWith("\t")) times.push(current === -1 ? Math.floor(Date.now() / 1000) : current);
  }
  return times;
}

/**
 * Newest line time per record. `start` matches the line that opens a record
 * and captures its slug; the record runs to the line before the next match.
 */
function recordTimes(rel, start, offset = 0) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) return {};
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  const times = blameTimes(rel);
  const starts = [];
  lines.forEach((l, i) => {
    const m = start.exec(l);
    if (m) starts.push([m[1], i]);
  });
  const out = {};
  starts.forEach(([slug, s], n) => {
    const end = n + 1 < starts.length ? starts[n + 1][1] + offset : lines.length;
    let newest = 0;
    for (let i = Math.max(0, s + offset); i < end; i++) newest = Math.max(newest, times[i] ?? 0);
    out[slug] = Math.max(out[slug] ?? 0, newest);
  });
  return out;
}

// Tour records open on the "{" line above `    slug: "...",` (offset -1).
const SLUG_LINE = /^    slug: "([^"]+)",$/;
const INCLUDES_LINE = /^  "([a-z0-9-]+)": \{$/;

const en = recordTimes("lib/tours.ts", SLUG_LINE, -1);
const out = {};
for (const [slug, t] of Object.entries(en)) out[`en:${slug}`] = t;
for (const lang of LOCALES) {
  const overlay = recordTimes(`lib/tours.${lang}.ts`, SLUG_LINE, -1);
  const includes = recordTimes(`lib/tour-includes.${lang}.ts`, INCLUDES_LINE);
  for (const [slug, t] of Object.entries(en)) {
    out[`${lang}:${slug}`] = Math.max(t, overlay[slug] ?? 0, includes[slug] ?? 0);
  }
}

const iso = (s) => new Date(s * 1000).toISOString().replace(".000Z", "Z");
const sorted = Object.fromEntries(
  Object.entries(out)
    .filter(([, t]) => t > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, t]) => [k, iso(t)]),
);
fs.writeFileSync(OUT, JSON.stringify(sorted, null, 2) + "\n");
console.log(`tour-lastmod: ${Object.keys(sorted).length} tour pages dated from git`);
