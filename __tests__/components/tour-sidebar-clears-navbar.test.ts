import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * The owner sent a screenshot on 2026-12-10: on a laptop, the sticky
 * "Overview / Itinerary / What's Included / Book" bar covered the top of the
 * booking card ("PRICE PER PERSON" was cut off) on every tour page.
 *
 * Below 1680px TourNavBar is a horizontal bar fixed at lg:top-20 (80px) and is
 * 46px tall (measured in Chromium at 1024-1600px: 80-126px). The booking card
 * was sticky at top-24 (96px), i.e. 30px under the bar. Nothing caught it:
 * both are valid classes, the page builds, and the overlap only appears once
 * the reader scrolls. (The section links were checked too and are fine: each
 * section's top padding keeps its heading ~80px below the bar.)
 *
 * The rule: on desktop widths where the bar is shown, the card's sticky top
 * must be at least the bar's top plus its height.
 */
const ROOT = path.resolve(__dirname, "../..");
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");
const BAR_HEIGHT = 46; // py-3 + text-sm line, measured 2026-12-10

// Tailwind spacing scale: top-N = N * 4px; top-[Npx] literal.
const px = (cls: string) => {
  const lit = cls.match(/top-\[(\d+)px\]/);
  if (lit) return Number(lit[1]);
  const n = cls.match(/top-(\d+(?:\.\d+)?)$/);
  return n ? Number(n[1]) * 4 : NaN;
};

describe("tour page: the booking card clears the section bar", () => {
  it("the sticky card's desktop top is below the bar", () => {
    const nav = read("components/tours/TourNavBar.tsx");
    const barClass = nav.match(/className="min-\[1680px\]:hidden fixed ([^"]+)"/)?.[1] ?? "";
    const barTop = px(barClass.split(" ").find((c) => c.startsWith("lg:top-"))?.slice(3) ?? "");
    expect(barTop, "TourNavBar's horizontal bar should be fixed with an lg:top-* class").toBeGreaterThan(0);

    const page = read("app/[lang]/tours/[slug]/page.tsx");
    const card = page.match(/<div id="tour-book"[\s\S]*?className="(sticky [^"]+)"/)?.[1] ?? "";
    // lg:top-* or lg:max-[1679px]:top-* (scoped to the widths where the bar shows).
    const lgTop = card.split(" ").find((c) => /^lg:(max-\[\d+px\]:)?top-/.test(c));
    expect(lgTop, `the booking card wrapper needs an lg:top-* class (found "${card}")`).toBeTruthy();
    const cardTop = px(lgTop!.replace(/^lg:(max-\[\d+px\]:)?/, ""));
    expect(
      cardTop,
      `The booking card sticks at ${cardTop}px but the section bar covers ` +
        `${barTop}-${barTop + BAR_HEIGHT}px. Raise the card's lg:top-* class.`,
    ).toBeGreaterThanOrEqual(barTop + BAR_HEIGHT);
  });
});
