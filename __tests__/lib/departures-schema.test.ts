import { describe, it, expect } from "vitest";
import { EVENTS, priceToursForEvent } from "@/lib/events";
import { departuresSchemaFor, eventSchemaFor } from "@/lib/events-format";
import { lowestGroupPrice } from "@/lib/tours";

/**
 * Our own set departures (the 8-day Toubkal + Sahara trip) had only a
 * breadcrumb in structured data, although the German departures page is one of
 * the pages ChatGPT sends visitors to (GA4, 18 Nov – 15 Dec 2026). Event markup
 * is withheld on purpose (Google's event guidelines are for public events), so
 * since 16 December these pages carry a TouristTrip instead.
 *
 * The rule that keeps it honest: the markup may only repeat what the page
 * prints. Every departure date, the seat price the page headlines, and no
 * availability claim, since seat counts are not tracked.
 */
describe("departures schema", () => {
  const own = EVENTS.filter((e) => e.departureDates?.length);

  it("there is at least one event with our own departures", () => {
    expect(own.length).toBeGreaterThan(0);
  });

  it("lists every departure date at the price the page headlines, with no availability claim", () => {
    for (const e of own) {
      const price = Math.min(...priceToursForEvent(e).map((t) => lowestGroupPrice(t).price));
      const s = departuresSchemaFor(e, { title: e.name, url: "https://x/t", priceEur: price }, "https://x/e")!;
      expect(s.subTrip.map((t) => t.departureTime)).toEqual(e.departureDates);
      expect(s.offers.price).toBe(String(price));
      expect(s.offers).not.toHaveProperty("availability");
      // The two kinds of markup never both apply.
      expect(eventSchemaFor(e)).toBeNull();
    }
  });
});
