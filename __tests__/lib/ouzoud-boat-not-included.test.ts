import { describe, expect, it } from "vitest";
import { TOURS } from "@/lib/tours";
import { toursFor } from "@/lib/tours-i18n";

/**
 * The boat at the foot of the Ouzoud falls is run by local boatmen and paid on
 * the spot (about 20–30 MAD a head). We never pay for it. Until 2026-12-16 the
 * private Ouzoud day trip listed "Boat ride at the falls" under includes in all
 * six languages, and its FAQ answered "Is there a boat ride?" with "Yes, and it
 * is included in the price". The shared Ouzoud trip and the Ouzoud cost article
 * already said the opposite, so the site contradicted itself. The owner noticed
 * while we were quoting a family of six. A client who booked from the page
 * would have expected six free boat rides at the falls.
 *
 * Nothing else catches this. It is valid text in every language, the page
 * builds, and the includes list of one tour has no reason to agree with
 * another's.
 *
 * Rule, for every Ouzoud tour in every locale: the boat is not in includes,
 * it is in excludes, and no sentence that mentions the boat says "included"
 * unless the same sentence says it is not, or that it is optional or paid there.
 */

const LOCALES = ["en", "fr", "es", "de", "it", "ar"] as const;
const BOAT = /boat|barque|barca|boot|قارب/i;
const INCLUDED = /includ|inclu|compris|compreso|enthalten|inklusive|inbegriffen|مشمول|يشمل/i;
const DENIED =
  /\bnot\b|extra|optional|paid on|pas compris|n'est pas|supplément|facultati|sur place|\bno\b|aparte|opcional|allí|nicht|vor Ort|\bnon\b|a parte|sul posto|غير|اختياري|على حدة|عين المكان/i;

function catalogue(lang: (typeof LOCALES)[number]) {
  return lang === "en" ? TOURS : toursFor(lang);
}

describe("the Ouzoud boat ride is never sold as included", () => {
  const ouzoud = LOCALES.flatMap((lang) =>
    catalogue(lang)
      .filter((t) => t.slug.includes("ouzoud"))
      .map((t) => ({ lang, t })),
  );

  it("finds the Ouzoud tours in every locale", () => {
    for (const lang of LOCALES) {
      expect(ouzoud.filter((o) => o.lang === lang).length, `no Ouzoud tour found in ${lang}`).toBeGreaterThan(0);
    }
  });

  it("the boat is in excludes, not includes", () => {
    const bad: string[] = [];
    for (const { lang, t } of ouzoud) {
      if ((t.includes ?? []).some((s) => BOAT.test(s))) bad.push(`${lang} ${t.slug}: boat listed under includes`);
      if (!(t.excludes ?? []).some((s) => BOAT.test(s))) bad.push(`${lang} ${t.slug}: boat missing from excludes`);
    }
    expect(
      bad,
      "The Ouzoud boat is paid to the boatmen on the spot. Move it from includes to excludes\n" +
        "(lib/tours.<lang>.ts and lib/tour-includes.<lang>.ts):\n  " + bad.join("\n  "),
    ).toEqual([]);
  });

  it("no sentence says the boat is included", () => {
    const bad: string[] = [];
    for (const { lang, t } of ouzoud) {
      const texts = [
        t.description,
        t.shortDescription,
        t.seoDescription,
        ...(t.highlights ?? []),
        ...(t.brief ?? []),
        ...(t.itinerary ?? []).map((d) => d.description),
        // Answers only: a question ("Is the boat ride included?") asserts nothing.
        ...(t.faq ?? []).map((f) => f.a),
      ].filter((x): x is string => typeof x === "string");
      for (const text of texts) {
        for (const sentence of text.split(/(?<=[.!?:;؟])\s+/)) {
          if (BOAT.test(sentence) && INCLUDED.test(sentence) && !DENIED.test(sentence)) {
            bad.push(`${lang} ${t.slug}: "${sentence.slice(0, 120)}"`);
          }
        }
      }
    }
    expect(
      bad,
      "These sentences tell the client the Ouzoud boat is included. It is not: it costs about\n" +
        "20–30 MAD per person, paid on the spot. Rewrite each:\n  " + bad.join("\n  "),
    ).toEqual([]);
  });
});
