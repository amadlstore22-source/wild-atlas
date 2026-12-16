import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Translate, Certificate, ArrowLeft, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { GUIDES } from "@/lib/guides";
import { getGuideFor } from "@/lib/guides-i18n";
import { toursFor } from "@/lib/tours-i18n";
import { getDictionary, hasLocale, LOCALES } from "../../dictionaries";
import { pickDict } from "@/lib/dict-slice";
import TourCard from "@/components/ui/TourCard";
import { whatsappUrl } from "@/lib/constants";
import JsonLd from "@/components/seo/JsonLd";
import { WhatsAppLink } from "@/components/ui/ContactLinks";
import { hreflangForPath } from "@/lib/seo/hreflang";
import { toCardData } from "@/lib/tours";

type GuideParams = { params: Promise<{ lang: string; id: string }> };

export async function generateStaticParams() {
  return GUIDES.flatMap((g) =>
    LOCALES.map((lang) => ({ lang, id: g.id }))
  );
}

export async function generateMetadata({ params }: GuideParams): Promise<Metadata> {
  const { id, lang } = await params;
  // Localised lookup and suffix. Both were English-only, so every locale's
  // guide page carried an identical English title and bio in the SERP even
  // though the page body was translated.
  if (!hasLocale(lang)) return {};
  const guide = getGuideFor(lang, id) ?? GUIDES.find((g) => g.id === id);
  if (!guide) return {};
  const dict = await getDictionary(lang);

  /**
   * `shortBio` is the bio shown on the page, and it runs to 260-290 characters
   * in the translated locales -- well past the ~160 Google renders, so the
   * snippet was cut mid-sentence. Trim a copy for the meta tag at a sentence
   * or clause boundary, leaving the bio itself untouched: the page wants the
   * whole thing, the SERP wants the first idea.
   */
  const metaDescription = (() => {
    const bio = guide.shortBio;
    if (bio.length <= 160) return bio;
    let best = "";
    for (const m of bio.matchAll(/[.!?。]\s|\s[—–]\s|:\s|,\s/g)) {
      const cut = bio.slice(0, m.index! + 1).replace(/[\s,;:—–]+$/, "");
      if (cut.length <= 160 && cut.length >= 100) best = cut;
    }
    if (!best) return bio.slice(0, 157).replace(/\s+\S*$/, "") + "…";
    return /[.!?。]$/.test(best) ? best : best + ".";
  })();

  return {
    title: `${guide.name} — ${dict.seo.guideTitleSuffix}`,
    description: metaDescription,
    alternates: {
      canonical: `https://marrakechecotours.com/${lang}/guides/${id}`,
      languages: hreflangForPath(LOCALES, `/guides/${id}`),
    },
  };
}

export default async function GuideProfilePage({ params }: GuideParams) {
  const { id, lang } = await params;
  if (!hasLocale(lang)) notFound();
  const guide = getGuideFor(lang, id);
  if (!guide) notFound();
  const dict = await getDictionary(lang);
  const g = dict.guidesPage;

  const guidedTours = toursFor(lang).filter((t) => guide.routesLed.includes(t.slug));

  const guideJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: guide.name,
    jobTitle: guide.role,
    // Same @id as the organisation node on the home and about pages, so the
    // guide is tied to that one entity rather than to a second, nameless copy.
    worksFor: { "@type": "TravelAgency", "@id": "https://marrakechecotours.com/#organization", name: "Marrakech Eco Tours", url: "https://marrakechecotours.com" },
    knowsLanguage: guide.languages,
    description: guide.shortBio,
    url: `https://marrakechecotours.com/${lang}/guides/${id}`,
  };

  return (
    <>
      <JsonLd data={guideJsonLd} />

      {/* ── Back link ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <Link
          href={`/${lang}/guides`}
          className="inline-flex items-center gap-2 text-ink-soft hover:text-forest text-sm font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4 arrow-back" />
          {g.allGuides}
        </Link>
      </div>

      {/* ── Profile hero ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-12 items-start">

          {/* Left: avatar + quick facts */}
          <div className="lg:sticky lg:top-24">
            <div className="bg-card rounded-[4px] border border-sand-deep overflow-hidden shadow-sm">
              {/* Avatar */}
              <div className="relative h-72 bg-gradient-to-br from-indigo/10 to-forest/25 flex items-center justify-center">
                {/* TODO: replace with <Image src={`/images/guides/${guide.id}.jpg`} ...> once real photo is available */}
                <div
                  className="w-40 h-40 rounded-full flex items-center justify-center text-white font-bold text-6xl shadow-2xl"
                  style={{ background: "linear-gradient(135deg, #24408E 0%, #1B2645 100%)" }}
                >
                  {guide.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                {guide.isFounder && (
                  <div className="absolute top-4 right-4 bg-sunset/90 text-white text-xs font-bold px-3 py-1 rounded-full">
                    {g.coFounder}
                  </div>
                )}
                {guide.isLegacy && (
                  <div className="absolute top-4 right-4 tex-emerald/90 text-white text-xs font-bold px-3 py-1 rounded-full">
                    {g.legacyBadge}
                  </div>
                )}
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <h1 className="font-display text-charcoal text-2xl font-bold">{guide.name}</h1>
                  <div className="text-forest text-sm font-medium mt-1">{guide.role}</div>
                </div>

                <div className="space-y-3 text-sm text-ink-soft">
                  <div className="flex items-start gap-2.5">
                    <Certificate className="w-4 h-4 text-forest shrink-0 mt-0.5" weight="fill" />
                    <span>{g.yearsGuidingLicensed.replace("{years}", String(guide.yearsGuiding))}</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-sunset shrink-0 mt-0.5" weight="fill" />
                    <span>{guide.regions.join(", ")}</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Translate className="w-4 h-4 text-forest shrink-0 mt-0.5" weight="fill" />
                    <span>{guide.languages.join(", ")}</span>
                  </div>
                </div>

                {!guide.isLegacy && (
                  <WhatsAppLink
                    href={whatsappUrl(`Hello! I'd like to request ${guide.name} as my guide. Could you let me know their availability?`)}
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#15803D] text-white font-semibold text-sm hover:bg-[#166534] transition-colors"
                  >
                    <WhatsappLogo className="w-4 h-4" weight="fill" />
                    {g.requestThisGuide}
                  </WhatsAppLink>
                )}
              </div>
            </div>
          </div>

          {/* Right: bio + specialties + tours */}
          <div className="space-y-12">

            {/* Bio */}
            <div>
              <p className="text-brass-deep text-xs font-bold uppercase tracking-[0.2em] mb-5">{g.aboutEyebrow}</p>
              <div className="prose prose-charcoal max-w-none space-y-4">
                {guide.longBio.split("\n\n").map((paragraph, i) => (
                  <p key={i} className="text-ink-soft leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>

            {/* Specialties */}
            <div>
              <p className="text-brass-deep text-xs font-bold uppercase tracking-[0.2em] mb-5">{g.specialtiesEyebrow}</p>
              <div className="flex flex-wrap gap-2">
                {guide.specialties.map((s) => (
                  <span
                    key={s}
                    className="px-4 py-2 rounded-full bg-forest/8 border border-forest/15 text-forest text-sm font-medium"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            {/* Tours this guide leads */}
            {guidedTours.length > 0 && (
              <div>
                {/* h2 keeps the h1 → h3 card sequence from skipping a level. */}
                <h2 className="text-brass-deep text-xs font-bold uppercase tracking-[0.2em] mb-5">{g.toursLedBy.replace("{name}", guide.name.split(" ")[0])}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {(() => {
                    const cardDict = pickDict(dict, "categories", "common", "featuredTours", "tours");
                    return guidedTours.map((tour) => (
                      <TourCard key={tour.id} tour={toCardData(tour)} lang={lang} dict={cardDict} />
                    ));
                  })()}
                </div>
              </div>
            )}

            {/* If legacy guide, link to about page */}
            {guide.isLegacy && (
              <div className="tex-emerald rounded-[4px] p-8 text-white">
                <h2 className="font-display text-xl font-bold text-white mb-3">{g.storyBehindTitle}</h2>
                <p className="text-white/65 text-sm leading-relaxed mb-5">
                  {g.storyBehindBody}
                </p>
                <Link
                  href={`/${lang}/about`}
                  className="inline-flex items-center gap-2 text-brass-glow font-semibold text-sm transition-colors"
                >
                  {g.readOurStory}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
