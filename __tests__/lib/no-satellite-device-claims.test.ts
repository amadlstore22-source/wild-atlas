import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * THE INCIDENT (2026-11-30). The M'Goun traverse listed "Emergency satellite
 * communication" as included, in its includes list, its price paragraph and
 * its cost post, in all six languages. The owner: the trek "is not dangerous
 * at all, so we will not need a satellite emergency device". A solo client
 * (M'Goun, July 2027) had asked whether the guide carries one, so the site
 * was promising equipment the team does not take.
 *
 * The Spanish and Italian SIM-card posts went further on their own: "in both
 * cases the guide carries a satellite phone" (desert and Toubkal tours), a
 * sentence the English, French, German and Arabic versions never had. It was
 * added in translation and nothing caught it: the text is valid TypeScript,
 * the pages build, and only a reader comparing languages would notice.
 *
 * Rule: no page promises a satellite phone or satellite emergency device.
 * Map imagery ("Esri satellite tiles") is a different thing and is allowed.
 * If the team ever does carry one, ask the owner first, then delete this test.
 */
const ROOTS = ["lib", "dictionaries"];
const CLAIM = /satellit|satelital|satélite|ساتل|الأقمار الصناعية|اتصالاً فضائياً|thuraya|inreach/i;
const MAP_CONTEXT = /imagery|esri|tile|map/i;

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /\.(ts|tsx|json)$/.test(e.name) ? [join(dir, e.name)] : [],
  );
}

describe("no satellite-device claims", () => {
  it("never promises a satellite phone or emergency device, in any language", () => {
    const wrong: string[] = [];
    for (const root of ROOTS)
      for (const f of files(root))
        readFileSync(f, "utf8")
          .split(/\r?\n/)
          .forEach((line, i) => {
            if (CLAIM.test(line) && !MAP_CONTEXT.test(line)) wrong.push(`${f}:${i + 1}: ${line.trim().slice(0, 120)}`);
          });
    expect(
      wrong,
      "The team does not carry a satellite device (owner, 2026-11-30). Remove these claims in every language:\n  " +
        wrong.join("\n  "),
    ).toEqual([]);
  });
});
