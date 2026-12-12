import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * Microsoft Clarity logged dead clicks (a click that changes nothing) on
 * /en/tours/sahara-3day-marrakech, the most visited tour, on mobile and PC in
 * the three days to 2026-10-11. A headless click-through of the live page found
 * what looked tappable and was not:
 *
 *  - "5.0/5 · 122 TripAdvisor reviews" in the trust strip under every tour hero.
 *    Visitors tap a rating to read the reviews; it was plain text, while the
 *    same listing is linked everywhere else on the site.
 *  - Every tour card on the site (homepage, tour lists, categories, "More …
 *    Adventures"): only the "View Tour" button was a link. The photo, title and
 *    highlights did nothing, even though the card lifts on hover like a link.
 *  - The category label in the tour hero ("Desert"), which also showed the
 *    English word on all six locales.
 *
 * Nothing catches this. The pages build, typecheck, render and pass every other
 * test; the only symptom is a visitor tapping, getting nothing, and leaving.
 * These checks keep each fix in place across all tours and both card variants.
 */

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");

describe("no dead clicks on tour pages and cards", () => {
  it("the trust strip's TripAdvisor rating links to the listing in a new tab", () => {
    const src = read("components/tours/TourTrustBar.tsx");
    expect(src, "The rating item must carry href: TRIPADVISOR.url").toMatch(/href:\s*TRIPADVISOR\.url/);
    expect(src, "Linked items must open in a new tab with rel=noopener").toMatch(/target="_blank"\s+rel="noopener noreferrer"/);
  });

  /**
   * Clarity, 2026-10-20: a visitor from Italy (via ChatGPT) sent the booking
   * form on the Agafay dinner, came back three minutes later, tapped "Risposta
   * umana rapida" in this strip (a dead click) and then found WhatsApp further
   * down. A promise of a fast reply should be the way to get one.
   */
  it("the trust strip's 'Fast human reply' opens WhatsApp about this tour", () => {
    const src = read("components/tours/TourTrustBar.tsx");
    expect(src).toMatch(/label:\s*t\.fastReply,.*href:\s*whatsappUrl\(WHATSAPP_MESSAGES\.tour\(tourTitle\)\)/);
  });

  /**
   * The homepage has its own trust strip (components/sections/TrustBar.tsx),
   * separate from the one under tour heroes, and the first fix missed it. A
   * Clarity recording on 2026-10-12 showed a visitor from Instagram on the
   * Spanish homepage tapping "Valorado con 5.0 / 5" twice (two dead clicks)
   * before leaving. The same strip also printed "14 days" and "30+ yrs" in
   * English on all six locales.
   */
  it("the homepage trust strip's rating links to the listing, in the visitor's language", () => {
    const src = read("components/sections/TrustBar.tsx");
    expect(src, "The rating signal must carry href: TRIPADVISOR.url").toMatch(/href:\s*TRIPADVISOR\.url/);
    expect(src, "Linked signals must open in a new tab with rel=noopener").toMatch(/target="_blank"\s+rel="noopener noreferrer"/);
    expect(src, 'Units must come from the dictionary, not hard-coded "days"/"yrs"').not.toMatch(/`[^`]*\}\s*(days|yrs)`/);
  });

  /**
   * The footer has a third rating strip ("★★★★★ 5.0 average rating · 1,000+
   * happy travellers"), on every page of the site, and both earlier fixes
   * missed it. A Clarity recording on 2026-12-12 showed a German family on a
   * phone read the 4-day family Atlas trek, open About, email us, then tap the
   * footer stars twice (two dead clicks) before writing their enquiry. They
   * were checking the reviews right before booking and got nothing.
   */
  it("the footer's star rating links to the listing in a new tab", () => {
    const src = read("components/layout/Footer.tsx");
    const block = src.slice(src.indexOf("★★★★★") - 400, src.indexOf("copy.avgRating") + 40);
    expect(
      block,
      "The footer's ★★★★★ rating must sit inside <a href={TRIPADVISOR.url} target=\"_blank\" rel=\"noopener noreferrer\">\n" +
        "so a tap opens the reviews instead of doing nothing.",
    ).toMatch(/<a\s+href=\{TRIPADVISOR\.url\}\s+target="_blank"\s+rel="noopener noreferrer"/);
  });

  it("every TourCard variant is clickable as a whole, not just its button", () => {
    const src = read("components/ui/TourCard.tsx");
    const variants = (src.match(/<m\.article/g) ?? []).length;
    const overlays = (src.match(/\{cardLink\(/g) ?? []).length;
    expect(
      overlays,
      `TourCard renders ${variants} card variant(s) but only ${overlays} whole-card link overlay(s).\n` +
        `Give each <m.article> a {cardLink(...)} so the photo, title and text open the tour.`,
    ).toBe(variants);
  });

  it("the tour hero's category label links to its category page", () => {
    const src = read("app/[lang]/tours/[slug]/page.tsx");
    expect(src, "The category Badge must render as a Link to /{lang}/categories/{category}").toMatch(
      /render=\{<Link href=\{`\/\$\{lang\}\/categories\/\$\{tour\.category\}`\}/,
    );
  });
});
