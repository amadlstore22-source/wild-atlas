import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/**
 * On the shared Merzouga 3-day the standard tent has a shared bathroom block
 * and no heater; a tent with its own bathroom and a heater costs extra. The
 * owner put that extra at €30 (2026-10-23), then €40 (2026-12-11), then €50
 * (2026-12-17). The site still said €30 in the tour FAQ in six languages and
 * in the luxury-vs-standard camp post after both rises, and two client emails
 * that week quoted the old figure from the page. Nothing else catches it: the
 * number is prose, and the page builds.
 *
 * When the price changes again, change CURRENT, then every line this lists.
 */
const CURRENT = 50;

const LIB = path.resolve(__dirname, "../../lib");
const files = readdirSync(LIB).filter((f) => /^(blog|tours)(\.[a-z]{2})?(\.part\d)?\.ts$/.test(f));

function record(text: string, slug: string): string {
  const at = text.indexOf(`    slug: "${slug}",`);
  if (at < 0) return "";
  return text.slice(text.lastIndexOf("\n  {", at), text.indexOf("\n  },", at));
}

// A price within 60 characters after the word "bathroom", in any locale. (The
// luxury-camp upgrade, "€80 more", is a different product and never sits there.)
const PRICE_NEAR_BATHROOM =
  /(?:bathroom|baño|bagno|salle de bain|eigenem Bad|حمام|حمّام)[^.\n]{0,60}?(?:€\s?(\d{2})|(\d{2})\s?€|(\d{2}) يورو)/gi;

describe("shared Merzouga private-bathroom tent upgrade", () => {
  it("every page quotes the current upgrade price", () => {
    const wrong: string[] = [];
    let seen = 0;
    for (const f of files) {
      const text = readFileSync(path.join(LIB, f), "utf8");
      const slug = f.startsWith("tours") ? "shared-merzouga-3day-marrakech" : "luxury-vs-standard-desert-camp-morocco";
      const rec = record(text, slug);
      for (const m of rec.matchAll(PRICE_NEAR_BATHROOM)) {
        const n = Number(m.slice(1).find(Boolean));
        seen++;
        if (n !== CURRENT) wrong.push(`${f}: …${m[0].slice(0, 90)}…`);
      }
    }
    expect(seen, "No upgrade price found: has the FAQ wording changed?").toBeGreaterThanOrEqual(6);
    expect(
      wrong,
      `The private-bathroom tent on the shared Merzouga tour is €${CURRENT} per person\n` +
        `(owner, 2026-12-17). Change these to €${CURRENT}:\n  `,
    ).toEqual([]);
  });
});
