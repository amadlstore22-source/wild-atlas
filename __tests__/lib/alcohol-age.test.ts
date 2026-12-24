import { describe, it, expect } from "vitest";
import { blogPostsFor } from "@/lib/blog-i18n";

/**
 * From July to December 2026 the "Alcohol in Morocco" post told readers, in
 * six languages, that "the legal drinking age is 18" (search description,
 * FAQ and body). Morocco's alcohol law says 16: Arrêté n° 3-177-66 of
 * 17 July 1967 (BO n° 2856) forbids licensed venues to sell or give alcohol
 * to under-16s (art. 30) and to admit unaccompanied under-16s (art. 29). No
 * Moroccan text sets 18 for alcohol; 18 is the age of majority, which is why
 * travel sites repeat it.
 *
 * Search Console showed people asking Google "what is the legal drinking age
 * in morocco" and landing on that post. Nothing else would catch a wrong legal
 * fact: it is valid text and the page builds. So every post, in every
 * language, is checked for an 18-year drinking-age claim, and the alcohol post
 * must state 16 in its answer box and FAQ.
 */
const LOCALES = ["en", "fr", "es", "de", "it", "ar"] as const;

// "drinking age is 18", "legal for anyone over 18", "Legal ab 18", "dai 18 anni"…
const CLAIM18 = [
  /drinking age[^.]{0,30}\b18\b/i,
  /legal for (anyone|everyone) over 18/i,
  /âge légal[^.]{0,40}\b18 ans/i,
  /légal (dès|à partir de) 18/i,
  /edad legal para beber[^.]{0,20}\b18\b/i,
  /mayor de 18 años, vendido/i,
  /Mindestalter zum Trinken[^.]{0,20}\b18\b/i,
  /legal ab 18/i,
  /età legale per bere[^.]{0,20}\b18\b/i,
  /dai 18 anni/i,
  /السن القانونية للشرب 18/,
  /قانونية لكل من يتجاوز 18/,
];

describe("Morocco's legal drinking age is stated as the 1967 law sets it", () => {
  it("no post, in any language, says the drinking age is 18", () => {
    const off: string[] = [];
    for (const l of LOCALES)
      for (const p of blogPostsFor(l)) {
        const text = [p.seoDescription ?? "", p.excerpt, p.content, p.answer?.text ?? "", ...(p.faq ?? []).map((f) => f.a)].join("\n");
        const hit = CLAIM18.find((re) => re.test(text));
        if (hit) off.push(`${l}: ${p.slug} (${hit})`);
      }
    expect(off, `These posts give 18 as Morocco's drinking age. The law (Arrêté n° 3-177-66, 1967) sets 16; reword to match the alcohol post:\n  ${off.join("\n  ")}`).toEqual([]);
  });

  it("the alcohol post answers the age question with 16 in every language", () => {
    const off: string[] = [];
    for (const l of LOCALES) {
      const p = blogPostsFor(l).find((x) => x.slug === "alcohol-in-morocco");
      if (!p) { off.push(`${l}: post missing`); continue; }
      if (!/\b16\b/.test(p.answer?.text ?? "")) off.push(`${l}: answer box does not give 16`);
      if (!(p.faq ?? []).some((f) => /^16\b|\b16\b/.test(f.a) && /3-177-66/.test(f.a))) off.push(`${l}: no FAQ giving 16 with its source (Arrêté n° 3-177-66)`);
    }
    expect(off, `Restore the drinking-age answer box / FAQ on alcohol-in-morocco:\n  ${off.join("\n  ")}`).toEqual([]);
  });
});
