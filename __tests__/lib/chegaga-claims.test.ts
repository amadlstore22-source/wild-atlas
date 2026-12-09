import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { TOURS } from "@/lib/tours";

/**
 * Erg Chegaga facts, found 2026-12-10 while comparing our Chegaga tour page with
 * the listings Google ranks for "3 day erg chegaga desert tour from marrakech".
 *
 * Our own pages disagreed with each other, in all six languages:
 *   - Dune height: the tour page and the weather post said the dunes rise 120 m;
 *     the comparison post said Chegaga is lower than Erg Chebbi (150 m); the cost
 *     post said Chebbi is only "marginally" taller. Operator sites say 300 m. We
 *     measured it from the Copernicus 90 m DEM: Erg Chebbi's biggest dunes stand
 *     145 m above the ground around them (published ~150 m, so the method works),
 *     Chegaga's 40-60 m (Wikipedia: "over 50 m"). The owner chose "up to about
 *     60 m". Any height above 80 m attached to Chegaga is therefore wrong.
 *   - The 4x4 crossing from M'Hamid: "2-3 hours" in the itinerary text, "3-4 h"
 *     in the itinerary field, the brief and two post tables, and "a bumpy hour"
 *     in the FAQ. Owner: 2-3 hours.
 *   - Distance: the cost post said "roughly 550 km each way"; Marrakech to
 *     M'Hamid is about 450 km (Rome2Rio 446 km; our tour page 460 km).
 *
 * Nothing caught any of it: valid TypeScript, the pages build, and only a reader
 * holding two pages side by side notices. AI answers quote these sentences.
 */

const LIB = path.resolve(__dirname, "../../lib");
const FILES = readdirSync(LIB)
  .filter((f) => /^(blog(\.[a-z]{2}\.part\d)?|tours(\.[a-z]{2})?|tour-includes\.[a-z]{2})\.ts$/.test(f))
  .map((f) => ({ file: f, text: readFileSync(path.join(LIB, f), "utf8").replace(/\r\n/g, "\n") }));

const CHEGAGA = /chegaga|chigaga|شݣاݣة|شيݣاݣة|شكاكة/i;
const CHEBBI = /chebbi|الشبي/i;
const DUNE = /dune|duna|düne|كثب|erg\b|sand|sable|arena|sabbia|رمل/i;

const sentences = (t: string) =>
  t.replace(/\n(?!\n)/g, " ").split(/(?<=[.!?؟])\s+|\n\s*\n|",\s*a:\s*"|\|/);

describe("Erg Chegaga facts stay consistent across the site", () => {
  it("no sentence gives Chegaga's dunes a height above 80 m", () => {
    const HEIGHT = /(\d{2,3})\s?(m|metres|meters|mètres|metros|Meter|metri|م|متراً|مترا)(?![a-zA-Z0-9²])/g;
    const bad: string[] = [];
    for (const { file, text } of FILES) {
      for (const s of sentences(text)) {
        if (!CHEGAGA.test(s) || !DUNE.test(s)) continue;
        for (const m of s.matchAll(HEIGHT)) {
          const n = Number(m[1]);
          // A sentence comparing the two ergs may quote Chebbi's ~150 m.
          if (n <= 80 || (CHEBBI.test(s) && n >= 140 && n <= 160)) continue;
          bad.push(`${file}: ${n} m in "${s.trim().slice(0, 140)}"`);
        }
      }
    }
    expect(
      bad,
      `Chegaga's tallest dunes are about 50-60 m (DEM measurement, owner-approved\n` +
        `wording "up to about 60 m"). Erg Chebbi's ~150 m are the taller ones:\n  ` + bad.join("\n  "),
    ).toEqual([]);
  });

  it("every quoted 4x4 crossing time matches the itinerary", () => {
    const tours = TOURS.filter((t) => CHEGAGA.test(t.slug));
    const fields = new Set(
      tours.flatMap((t) => (t.itinerary ?? []).map((d) => d.driving ?? "").filter((d) => /4x4/.test(d))),
    );
    expect(fields.size, `Chegaga tours disagree on the 4x4 crossing time: ${[...fields].join(" / ")}`).toBe(1);
    const [lo, hi] = ([...fields][0].match(/(\d+)\s?[–-]\s?(\d+)/) ?? []).slice(1).map(Number);
    expect(lo, "the itinerary's 4x4 driving field should read like '2–3 h (4x4)'").toBeGreaterThan(0);

    // "3–4 h by 4x4", "(3 to 4 hours)", "3 à 4 h en 4x4", "3–4 Std. im 4x4", "3 إلى 4 ساعات" ...
    const RANGE = /(\d)\s?(?:–|-|to|à|a|bis|إلى|o)\s?(\d)\s?(?:h\b|hours|heures|horas|Stunden|Std|ore\b|ساعات)/g;
    const bad: string[] = [];
    for (const { file, text } of FILES) {
      for (const s of sentences(text)) {
        if (!/4x4|piste|off-road|hors piste|todoterreno|offroad|fuoristrada|دفع رباعي/i.test(s)) continue;
        if (!CHEGAGA.test(s) && !/M'Hamid|امحاميد/i.test(s)) continue;
        for (const m of s.matchAll(RANGE)) {
          const near = s.slice(Math.max(0, m.index! - 40), m.index! + m[0].length + 40);
          if (!/4x4|piste|off-road|hors piste|todoterreno|offroad|fuoristrada|دفع رباعي/i.test(near)) continue;
          if (Number(m[1]) !== lo || Number(m[2]) !== hi) bad.push(`${file}: "${m[0]}" in "${near.trim()}"`);
        }
      }
    }
    expect(
      bad,
      `The M'Hamid-Chegaga 4x4 crossing takes ${lo}-${hi} h (owner, 2026-12-10; the itinerary\n` +
        `field says so). These sentences quote a different range:\n  ` + bad.join("\n  "),
    ).toEqual([]);
  });

  it("Marrakech to M'Hamid is quoted as about 450 km, not 550", () => {
    const bad: string[] = [];
    for (const { file, text } of FILES) {
      // Only blocks about Chegaga: a post or tour whose slug names it.
      for (const block of text.split(/\n    slug: "|\n  "(?=[a-z0-9-]+": \{)/)) {
        if (!/^[a-z0-9-]*chegaga/.test(block)) continue;
        for (const m of block.matchAll(/(\d{3})\s?(km|كم|كيلومتر)/g)) {
          const n = Number(m[1]);
          if (n > 480 && n < 700) bad.push(`${file} ${block.slice(0, 40).split('"')[0]}: ${n} km`);
        }
      }
    }
    expect(
      bad,
      `Marrakech to M'Hamid, where the piste to Chegaga starts, is about 450 km\n` +
        `(Rome2Rio 446 km; the tour itinerary says ≈460 km):\n  ` + bad.join("\n  "),
    ).toEqual([]);
  });
});
