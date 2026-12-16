import { describe, it, expect } from "vitest";
import sitemap from "@/app/sitemap";
import { TOURS } from "@/lib/tours";
import TOUR_LASTMOD from "@/lib/tour-lastmod.json";

/**
 * Until 2026-12-16 every tour page in the sitemap, in all six languages,
 * carried the same hard-coded date (2026-11-20). Tours were rewritten after it
 * (Erg Chegaga on 10 Dec, the Ouzoud boat fix on 16 Dec), and the sitemap told
 * Google nothing had changed, so recrawls waited on IndexNow and the Indexing
 * API alone. Found in the AI SEO audit of 16 December 2026.
 *
 * lib/tour-lastmod.json is generated from git blame by
 * scripts/build-tour-lastmod.mjs (prebuild) and committed, because Vercel's
 * shallow clone cannot compute it. If this fails after adding a tour, run
 * `node scripts/build-tour-lastmod.mjs` and commit the JSON.
 */
const LOCALES = ["en", "fr", "es", "de", "it", "ar"];
const map = TOUR_LASTMOD as Record<string, string>;

describe("tour lastmod", () => {
  it("every tour in every locale has a date from git", () => {
    const missing = LOCALES.flatMap((l) => TOURS.map((t) => `${l}:${t.slug}`)).filter((k) => !map[k]);
    expect(missing, "Run node scripts/build-tour-lastmod.mjs and commit lib/tour-lastmod.json:\n  " + missing.join("\n  ")).toEqual([]);
  });

  it("the sitemap no longer gives every tour page the same date", () => {
    const tourDates = new Set(
      sitemap()
        .filter((u) => u.url.includes("/tours/"))
        .map((u) => new Date(u.lastModified as Date).toISOString()),
    );
    expect(tourDates.size).toBeGreaterThan(1);
  });
});
