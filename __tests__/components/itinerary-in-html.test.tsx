import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import TourItinerary from "@/components/tours/TourItinerary";
import { toursFor } from "@/lib/tours-i18n";
import type { Dictionary } from "@/app/[lang]/dictionaries";

/**
 * THE INCIDENT (found 2026-12-09, competitor audit for the Clarity AI
 * Visibility topics): the itinerary accordion rendered a day's text only while
 * that day was open (`{isOpen && ...}`). Day 1 starts open, so the server HTML
 * of every tour page carried day 1's description and nothing for days 2+; the
 * rest existed only in the JavaScript payload. Visitors saw no difference.
 * Crawlers that do not run JavaScript (AI search bots) read one day of a
 * 15-day trek, while the competitor tour pages ChatGPT cited instead carry the
 * full day-by-day text (3,500–4,300 words). "Route-based itinerary
 * storytelling" was a gap Clarity listed for the Sahara topic.
 *
 * Nothing else catches it: the page builds, looks right, and Google renders
 * JavaScript. This test renders the component on the server, as the build
 * does, and requires every day's description of every tour in every locale to
 * be in the HTML, with only the first day visible.
 */

const LOCALES = ["en", "fr", "es", "de", "it", "ar"] as const;
const dict = {
  tourDetail: { dayByDayItinerary: "Itinerary", mealBreakfast: "Breakfast", mealLunch: "Lunch", mealDinner: "Dinner" },
} as unknown as Pick<Dictionary, "tourDetail">;

// React's server escaping, so a description is compared as it appears in HTML.
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

describe("tour itineraries in the server HTML", () => {
  it("carry every day's description, with only day 1 open, in every locale", () => {
    const missing: string[] = [];
    const wrongVisibility: string[] = [];
    let days = 0;
    for (const lang of LOCALES) {
      for (const tour of toursFor(lang)) {
        if (!tour.itinerary?.length) continue;
        const html = renderToString(<TourItinerary itinerary={tour.itinerary} dict={dict} />);
        for (const day of tour.itinerary) {
          days++;
          if (day.description && !html.includes(esc(day.description))) missing.push(`${lang}/${tour.slug} day ${day.day}`);
          const panel = html.match(new RegExp(`<div id="itinerary-day-${day.day}"([^>]*)>`))?.[1] ?? "";
          const hidden = /\shidden=""/.test(panel);
          if (hidden !== (day.day !== 1)) wrongVisibility.push(`${lang}/${tour.slug} day ${day.day}: hidden=${hidden}`);
        }
      }
    }
    expect(
      missing,
      `These itinerary days are not in the server HTML, so crawlers that don't run\n` +
        `JavaScript never see them. Render every day and hide closed ones with \`hidden\`\n` +
        `(components/tours/TourItinerary.tsx) instead of leaving them out:\n  ` +
        missing.slice(0, 40).join("\n  "),
    ).toEqual([]);
    expect(wrongVisibility, "Only day 1 should be open on first render:\n  " + wrongVisibility.slice(0, 40).join("\n  ")).toEqual([]);
    expect(days, "No itinerary days found: the tour catalogue failed to load").toBeGreaterThan(100);
    // Renders every tour in six locales (~290 pages): about 2 s alone, but past
    // the 5 s default when the whole suite runs in parallel.
  }, 30_000);
});
