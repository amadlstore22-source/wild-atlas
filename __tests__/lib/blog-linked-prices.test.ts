import { describe, it, expect } from "vitest";
import { blogPostsFor } from "@/lib/blog-i18n";
import { TOURS } from "@/lib/tours";
import { toursFor } from "@/lib/tours-i18n";

/**
 * THE INCIDENT (found 2026-12-09, while writing answer boxes for the AI
 * Visibility gaps): "Toubkal in 2, 3 or 4 Days" has two comparison tables.
 * The first quoted the two-person prices from the catalogue (€313 for the
 * 2-day, €586 for the 4-day). The second, a few paragraphs below, said €254,
 * €393, €393 and €468 for the same row, in all six languages. None of those
 * is a price any of the four tours has: the real two-person tiers are €313,
 * €452, €511 and €586. A reader comparing the two tables saw the same trek at
 * two prices, €59 to €118 apart.
 *
 * Nothing caught it because every existing price check finds a price by the
 * tour link beside it, in prose ("from €N per person for two"), and that row
 * had no links at all. The row now links each price to its tour, and this
 * test makes every price that is tied to a tour checkable:
 *
 *  1. A link whose label is just a price, "[€313](/en/tours/x)", must be one
 *     of tour x's real prices (any group-size tier, or its fixed-departure
 *     price).
 *  2. In a table row that links exactly one tour, a cell that starts with a
 *     price must be one of that tour's prices too.
 *
 * Fix a failure by correcting the post to the catalogue (lib/tours.ts is what
 * is sold), never the other way round.
 */
const LOCALES = ["en", "fr", "es", "de", "it", "ar"] as const;

const pricesOf = new Map(
  TOURS.map((t) => {
    const set = new Set<number>([t.price, ...(t.groupPricing ?? []).map((g) => g.price)]);
    const fd = (t as { fixedDeparture?: { price?: number; listPrice?: number } }).fixedDeparture;
    if (fd?.price) set.add(fd.price);
    if (fd?.listPrice) set.add(fd.listPrice);
    return [t.slug, set];
  }),
);

// Translated posts link tours by their localized URL segment (/fr/tours/
// circuit-desert-3-jours-marrakech); resolve it to the English slug the prices
// are keyed on, or those links would be skipped as "unknown".
const englishSlug = new Map(
  LOCALES.map((lang) => [
    lang,
    new Map(toursFor(lang).flatMap((t) => [[t.slug, t.slug], ...(t.localizedSlug ? [[t.localizedSlug, t.slug]] : [])] as [string, string][])),
  ]),
);

const num = (s: string) => Number(s.replace(/[.,\s  ]/g, ""));
// "€313", "€ 313", "313 €", "313 يورو", optionally after "from"/"ab"/"dès"/"desde"/"da"/"à partir de".
const PRICE = String.raw`(?:€\s?(\d[\d.,   ]*\d|\d)|(\d[\d.,   ]*\d|\d)\s?(?:€|يورو))`;
const PRICE_LINK = new RegExp(String.raw`\[(?:from |ab |dès |desde |da |à partir de )?${PRICE}\]\(\/(?:en|fr|es|de|it|ar)\/tours\/([a-z0-9-]+)\)`, "g");
const PRICE_CELL = new RegExp(String.raw`^(?:from |ab |dès |desde |da |à partir de )?${PRICE}(?:\s|$)`);
const TOUR_LINK = /\]\(\/(?:en|fr|es|de|it|ar)\/tours\/([a-z0-9-]+)\)/g;

describe("blog prices tied to a tour", () => {
  it("are one of that tour's real prices, in every locale", () => {
    const wrong: string[] = [];
    let checked = 0;
    for (const lang of LOCALES) {
      for (const post of blogPostsFor(lang)) {
        const text = [post.content, ...(post.faq ?? []).map((f) => f.a)].join("\n");
        for (const m of text.matchAll(PRICE_LINK)) {
          const [label, a, b] = [m[0], m[1], m[2]];
          const slug = englishSlug.get(lang)!.get(m[3]) ?? m[3];
          const ok = pricesOf.get(slug);
          if (!ok) continue; // unknown slug: the dead-link tests own that
          checked++;
          if (!ok.has(num(a ?? b))) wrong.push(`${lang}/${post.slug}: ${label} (${slug} sells at ${[...ok].sort((x, y) => x - y).join(", ")})`);
        }
        for (const line of post.content.split(/\r?\n/)) {
          if (!line.trim().startsWith("|")) continue;
          const tours = [...new Set([...line.matchAll(TOUR_LINK)].map((m) => englishSlug.get(lang)!.get(m[1]) ?? m[1]))];
          if (tours.length !== 1 || !pricesOf.has(tours[0])) continue;
          const ok = pricesOf.get(tours[0])!;
          for (const cell of line.split("|").map((c) => c.trim())) {
            const m = cell.match(PRICE_CELL);
            if (!m) continue;
            checked++;
            if (!ok.has(num(m[1] ?? m[2]))) wrong.push(`${lang}/${post.slug}: "${cell}" in the ${tours[0]} row (sells at ${[...ok].sort((x, y) => x - y).join(", ")})`);
          }
        }
      }
    }
    expect(
      wrong,
      `These blog prices are not a price the linked tour has. Correct the post to\n` +
        `lib/tours.ts (groupPricing tiers), not the tour to the post:\n  ` + wrong.join("\n  "),
    ).toEqual([]);
    expect(checked, "No tour-linked prices found: the price patterns no longer match the posts").toBeGreaterThan(50);
  });
});
