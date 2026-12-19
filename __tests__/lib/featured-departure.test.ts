import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { FEATURED_DEPARTURE, featuredDeparture } from "@/lib/featured-departure";
import { TOURS } from "@/lib/tours";
import { EVENTS } from "@/lib/events";

/**
 * 2026-12-19: a group of three asked for the 8-day Toubkal + Sahara trip on
 * 8 February 2027, outside its five set departures. The owner opened the date
 * and asked for it as a headline on every tour and blog page in all six
 * languages, so other travellers can join.
 *
 * The ways this goes wrong are quiet:
 *  - the strip announces a date the booking box does not sell, or the
 *    departures page does not list (three copies of one date: the tour, the
 *    event and the strip);
 *  - a language misses the strip's text, so the page prints nothing or a raw
 *    "{price}";
 *  - one of the two page templates stops rendering it.
 */
const ROOT = path.resolve(__dirname, "../..");
const LOCALES = ["en", "fr", "es", "de", "it", "ar"];

describe("featured departure headline", () => {
  it("announces a date the trip actually sells, at the trip's own price", () => {
    if (!FEATURED_DEPARTURE) return;
    const tour = TOURS.find((t) => t.slug === FEATURED_DEPARTURE!.tourSlug);
    expect(tour, `No tour "${FEATURED_DEPARTURE.tourSlug}"`).toBeDefined();
    expect(
      tour!.fixedDeparture?.dates,
      `Add ${FEATURED_DEPARTURE.date} to fixedDeparture.dates in lib/tours.ts, or the strip announces a date nobody can book`,
    ).toContain(FEATURED_DEPARTURE.date);
    const dep = featuredDeparture("2026-12-19");
    expect(dep?.price).toBe(tour!.price);
  });

  it("the departures page lists the same dates as the trip", () => {
    for (const e of EVENTS.filter((ev) => ev.departureDates?.length)) {
      const own = TOURS.find((t) => e.tourSlugs[0] === t.slug);
      expect(e.departureDates, `lib/events.ts "${e.slug}" departureDates must equal ${own?.slug} fixedDeparture.dates`)
        .toEqual(own?.fixedDeparture?.dates);
      expect(e.startDate, `"${e.slug}" startDate must be its first departure`).toBe(e.departureDates![0]);
    }
  });

  it("disappears once the date arrives", () => {
    if (!FEATURED_DEPARTURE) return;
    expect(featuredDeparture(FEATURED_DEPARTURE.date)).toBeNull();
  });

  it("every language has the strip's text, with a {price} slot", () => {
    const missing: string[] = [];
    for (const l of LOCALES) {
      const d = JSON.parse(readFileSync(path.join(ROOT, `dictionaries/${l}.json`), "utf8")).departureBanner;
      for (const k of ["label", "trip", "route", "from", "seats", "cta", "aria"]) if (!d?.[k]) missing.push(`${l}.departureBanner.${k}`);
      if (d?.from && !d.from.includes("{price}")) missing.push(`${l}.departureBanner.from has no {price}`);
      if (d?.seats && !d.seats.includes("{count}")) missing.push(`${l}.departureBanner.seats has no {count}`);
    }
    expect(missing, "Fill these in dictionaries/<lang>.json:\n  ").toEqual([]);
  });

  it("both the tour and the blog templates render it", () => {
    for (const p of ["app/[lang]/tours/[slug]/page.tsx", "app/[lang]/blog/[slug]/page.tsx"]) {
      expect(readFileSync(path.join(ROOT, p), "utf8"), `${p} must render <DepartureBanner …/>`).toMatch(/<DepartureBanner\b/);
    }
  });
});
