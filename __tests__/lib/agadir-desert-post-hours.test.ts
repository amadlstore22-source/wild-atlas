import { describe, it, expect } from "vitest";
import { blogPostsFor } from "@/lib/blog-i18n";
import { TOURS } from "@/lib/tours";

/**
 * "Can you visit the Sahara from Agadir?" compares the Agadir desert tours.
 * Until December 2026 its table said the 4-day trip's dunes "vary by route",
 * although the itinerary goes to Erg Chebbi every time, and the post said
 * nothing about the thing families ask first: how long each day in the car is.
 *
 * The post now gives each trip's daily driving hours (8.5, 5 and 12.5 hours on
 * the 3-day Merzouga trip, 8.5, 5, 9 and 6.5 on the 4-day). Those are copied
 * from the tours' own itineraries, and nothing checks a copied figure: the
 * page builds whatever the tour says. So this reads the hours straight from
 * the itineraries and requires every language to state them, and the table to
 * name Erg Chebbi for the 4-day.
 */
const LOCALES = ["en", "fr", "es", "de", "it", "ar"] as const;
const SLUG = "sahara-desert-from-agadir";

const hours = (slug: string) =>
  TOURS.find((t) => t.slug === slug)!.itinerary.map((d) => {
    const m = /≈\s*([\d.]+)\s*h/.exec(d.driving ?? "");
    if (!m) throw new Error(`${slug} day ${d.day}: no "≈N h" driving figure`);
    return m[1];
  });

describe("Sahara-from-Agadir post: driving hours match the itineraries", () => {
  it("states every day's driving hours of the 3-day and 4-day trips, in every language", () => {
    const want = [...new Set([...hours("merzouga-3day-agadir"), ...hours("desert-4day-agadir")])];
    const off: string[] = [];
    for (const l of LOCALES) {
      const p = blogPostsFor(l).find((x) => x.slug === SLUG);
      if (!p) { off.push(`${l}: post missing`); continue; }
      for (const h of want) {
        const local = h.replace(".", "[.,]");
        if (!new RegExp(`(^|[^\\d.,])${local}(?![\\d])`).test(p.content)) off.push(`${l}: no "${h}" hours`);
      }
    }
    expect(off, `Update the "With children" section of ${SLUG} to the itineraries' driving hours (${want.join(", ")}):\n  ${off.join("\n  ")}`).toEqual([]);
  });

  it("names Erg Chebbi for the 4-day trip in the comparison table", () => {
    const off: string[] = [];
    for (const l of LOCALES) {
      const row = blogPostsFor(l).find((x) => x.slug === SLUG)!.content.split("\n").find((r) => r.startsWith("| ") && /Chebbi|الشبي/.test(r));
      const last = row?.split("|").filter((c) => c.trim()).pop() ?? "";
      if (!/Chebbi|الشبي/.test(last)) off.push(`${l}: 4-day dunes cell is "${last.trim()}"`);
    }
    expect(off, `The 4-day Agadir trip goes to Erg Chebbi (desert-4day-agadir itinerary); fix the dunes row:\n  ${off.join("\n  ")}`).toEqual([]);
  });
});
