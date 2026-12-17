import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/**
 * The Toubkal refuge raised its prices (owner, 2026-12-17). The CAF 2026–27
 * tariff makes a bed with dinner and breakfast 420 MAD a night from May to
 * October and 470 MAD from November to April. Seven cost posts in six
 * languages still said 300–350 MAD: 42 table rows and sentences, plus every
 * do-it-yourself total built on them, so the 2-day total for two was ~250 MAD
 * low and the 4-day total ~1,900 MAD low. ChatGPT quotes these posts to people
 * planning the climb.
 *
 * Nothing else catches a stale figure: each post is valid TypeScript and
 * builds. The price lives in prose and Markdown tables, not one constant, so
 * the next change has to touch every row again. This checks they agree.
 *
 * The 15-day traverse's "village gîtes and refuges" row topped out at 350
 * too; mixed rows like it must end at the refuge price.
 *
 * When the refuge changes its prices again, change every row and the totals
 * that add it up (2-day: one night for two; 4-day: three nights for two), then
 * the range below, and record the date here.
 */
const CURRENT = { low: 420, high: 470 };

const LIB = path.resolve(__dirname, "../../lib");
const SOURCES = readdirSync(LIB)
  .filter((f) => /^blog(\.[a-z]{2})?(\.part\d)?\.ts$/.test(f))
  .map((f) => ({ file: f, text: readFileSync(path.join(LIB, f), "utf8") }));

// A cost-table row for a Toubkal or mountain refuge night, in any locale:
// | Toubkal Refuge, bed + half board | 420–470 MAD / night | ...
const ROW = /^\|\s*[^|]*(refuge|refugio|rifugi|hütte|ملجأ|ملاجئ)[^|]*\|\s*(\d{3})\s?(?:–|-|à)\s?(\d{3})\s*(?:MAD|درهم)\s*\/[^|]*\|/gim;

describe("Toubkal refuge price", () => {
  it("every refuge cost row quotes the current half-board price", () => {
    const stale: string[] = [];
    let rows = 0;
    for (const { file, text } of SOURCES) {
      for (const m of text.matchAll(ROW)) {
        rows++;
        // A row that mixes village gîtes with refuges starts lower; its ceiling is still the refuge.
        const mixed = /g[îi]te|ضيافة/i.test(m[0]);
        if (+m[3] !== CURRENT.high || (!mixed && +m[2] !== CURRENT.low)) stale.push(`${file}: ${m[0].trim().slice(0, 100)}`);
      }
    }
    expect(rows, "No refuge cost rows found: has the table format changed?").toBeGreaterThan(20);
    expect(
      stale,
      `These rows quote an old refuge price. A bed with dinner and breakfast is\n` +
        `${CURRENT.low}–${CURRENT.high} MAD (CAF 2026–27 tariff). Update each row and the totals built on it:\n  `,
    ).toEqual([]);
  });
});
