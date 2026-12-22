import { describe, it, expect } from "vitest";
import { blogPostsFor } from "@/lib/blog-i18n";
import { TOURS, perPersonPrice } from "@/lib/tours";
import { toursFor } from "@/lib/tours-i18n";

/**
 * The "7 days in Morocco from Agadir" post adds up tour prices into week
 * totals and a price range, and states how much the per-person price drops
 * for four travellers instead of two. Those are sums and percentages, not
 * prices, so the blog price tests (which check each quoted price against its
 * tour) never looked at them.
 *
 * By December 2026 all three were wrong in six languages: the summary table
 * gave the coast week as "about 330 EUR" while the text below it totalled
 * "roughly 847 EUR"; the FAQ said "470 to 600 EUR" when the weeks ran 515 to
 * 823+; and it claimed "18 to 39 percent on every multi-day tour we run" when
 * the catalogue ran 7 to 47. Raising the Agadir desert tour by EUR 109 made
 * the desert week EUR 823 and exposed it.
 *
 * Every figure here is recomputed from the live tour prices, so the next price
 * change on any of these tours fails this test instead of quietly making the
 * post wrong.
 */

const LOCALES = ["en", "fr", "es", "de", "it", "ar"] as const;
const SLUG = "7-day-agadir-itinerary-morocco";
const p2 = (slug: string) => perPersonPrice(TOURS.find((t) => t.slug === slug)!, 2);

// The three weeks, exactly as the post builds them.
const WEEKS = {
  desert: ["desert-4day-agadir", "paradise-valley-agadir", "taroudant-day-trip-agadir"],
  imperial: ["agadir-imperial-cities-6day"],
  coast: ["paradise-valley-agadir", "taroudant-day-trip-agadir", "anti-atlas-trekking-agadir", "agadir-to-essaouira-day-trip", "sous-massa-national-park"],
};
const totals = Object.fromEntries(Object.entries(WEEKS).map(([k, slugs]) => [k, slugs.reduce((s, x) => s + p2(x), 0)])) as Record<keyof typeof WEEKS, number>;

function postText(lang: (typeof LOCALES)[number]): string {
  const post = blogPostsFor(lang).find((p) => p.slug === SLUG);
  if (!post) throw new Error(`${lang}: post ${SLUG} not found`);
  return [post.content, ...(post.faq ?? []).map((f) => f.a)].join("\n");
}

describe("7-day Agadir itinerary: week totals, range and group discount", () => {
  it("states each week's total, worked out from the live tour prices, in every language", () => {
    const off: string[] = [];
    for (const lang of LOCALES) {
      const text = postText(lang);
      for (const [week, total] of Object.entries(totals)) {
        if (!new RegExp(String.raw`\b${total}\b`).test(text)) off.push(`${lang}: ${week} week should total ${total} EUR (per person, two travellers)`);
      }
    }
    expect(off, `Update the summary table and the "week total" lines of ${SLUG}:\n  ${off.join("\n  ")}`).toEqual([]);
  });

  it("gives an FAQ price range that spans the three weeks", () => {
    const lo = Math.min(...Object.values(totals));
    const hi = Math.max(...Object.values(totals));
    const off: string[] = [];
    for (const lang of LOCALES) {
      const m = /(\d{3})\D{1,6}(\d{3}) (?:EUR|يورو)/.exec(postText(lang));
      if (!m) {
        off.push(`${lang}: no "X to Y EUR" range found`);
        continue;
      }
      const [a, b] = [Number(m[1]), Number(m[2])];
      if (a > lo || b < hi || hi - b > 50 || lo - a > 50) off.push(`${lang}: says ${a}-${b}, weeks run ${lo}-${hi}`);
    }
    expect(off, `Fix the "How much does a week cost?" FAQ range:\n  ${off.join("\n  ")}`).toEqual([]);
  });

  it("quotes group discounts that match the tours it links", () => {
    // Two claims with two scopes: the FAQ speaks of the multi-day tours, the
    // body of "every private tour above", day trips included. Each quoted
    // range must match one of those, and both must appear.
    const off: string[] = [];
    for (const lang of LOCALES) {
      const text = postText(lang);
      const bySlug = new Map(toursFor(lang).flatMap((t) => [[t.slug, t.slug], ...(t.localizedSlug ? [[t.localizedSlug, t.slug]] : [])] as [string, string][]));
      const linked = new Set([...text.matchAll(/\]\(\/[a-z]{2}\/tours\/([a-z0-9-]+)\)/g)].map((m) => bySlug.get(m[1])).filter(Boolean) as string[]);
      const privateTours = [...linked].map((s) => TOURS.find((t) => t.slug === s)!).filter((t) => t.tourType !== "shared");
      const drop = (t: (typeof TOURS)[number]) => (1 - perPersonPrice(t, 4) / perPersonPrice(t, 2)) * 100;
      const span = (ts: typeof privateTours) => [Math.min(...ts.map(drop)), Math.max(...ts.map(drop))];
      const scopes = {
        "multi-day tours": span(privateTours.filter((t) => Number(/^(\d+)/.exec(t.duration)?.[1] ?? 1) > 1)),
        "all private tours": span(privateTours),
      };
      const claims = [...text.matchAll(/(\d{1,2})\D{1,12}(\d{1,2}) ?(?:%|percent|per cento|Prozent|في المئة)/g)].map((m) => [Number(m[1]), Number(m[2])]);
      if (claims.length < 2) off.push(`${lang}: expected two "X to Y percent" claims, found ${claims.length}`);
      const near = ([a, b]: number[], [lo, hi]: number[]) => Math.abs(a - lo) <= 1.5 && Math.abs(b - hi) <= 1.5;
      for (const c of claims) {
        if (!Object.values(scopes).some((s) => near(c, s))) {
          off.push(`${lang}: says ${c[0]}-${c[1]}%; ` + Object.entries(scopes).map(([k, [lo, hi]]) => `${k} drop ${lo.toFixed(1)}-${hi.toFixed(1)}%`).join(", "));
        }
      }
    }
    expect(off, `Fix the "four travellers rather than two" percentages:\n  ${off.join("\n  ")}`).toEqual([]);
  });
});
