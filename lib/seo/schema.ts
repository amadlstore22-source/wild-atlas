import type { Faq } from "./types";
import { stripMarkdownLinks } from "@/lib/localize-href";

const SITE = "https://marrakechecotours.com";

/**
 * Absolutises a site-relative asset path for structured data.
 *
 * JSON-LD has no base URL of its own: a relative `image` is resolved against
 * the schema.org vocabulary namespace, not this site, so Google cannot fetch
 * it and the image is simply dropped from any rich result. Every tour Product
 * and TouristTrip node shipped `/gallery/...` this way, and every destination
 * node did too.
 *
 * Idempotent, so it is safe to map over a mixed list: the gallery is
 * first-party today but a few nodes reference remote hosts.
 */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE}${path.startsWith("/") ? "" : "/"}${path}`;
}

/**
 * FAQPage node WITHOUT `@context`, so it can either be pushed into an existing
 * `@graph` (blog posts) or wrapped for a standalone script (tours, categories).
 *
 * Google requires the same Q&A to be visible on the page. Every caller of this
 * helper must also render <FaqSection> with the same data.
 */
export function buildFaqSchema(faq: Faq[], id?: string) {
  return {
    "@type": "FAQPage",
    ...(id ? { "@id": id } : {}),
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      // Visible answers render markdown links as links; the schema carries the
      // same words without the [label](/url) syntax so the two still match.
      acceptedAnswer: { "@type": "Answer", text: stripMarkdownLinks(f.a) },
    })),
  };
}

/** Standalone (script-ready) variant of the above. */
export function faqPageDocument(faq: Faq[]) {
  return { "@context": "https://schema.org", ...buildFaqSchema(faq) };
}

/**
 * `priceValidUntil` for Offer nodes, as an ISO date one year from build time.
 *
 * Google lists this as a recommended Offer property and may stop showing a
 * price it considers stale. It is deliberately derived from the build date
 * rather than hardcoded: a fixed date silently expires and then reads as a
 * *worse* signal than omitting the field, and nothing would fail loudly when
 * it did. Every deploy re-stamps it, so it stays valid for as long as the site
 * is maintained.
 */
export function priceValidUntil(from: Date = new Date()) {
  const until = new Date(from);
  until.setFullYear(until.getFullYear() + 1);
  return until.toISOString().slice(0, 10);
}

export interface Crumb {
  name: string;
  path: string;
}

/** BreadcrumbList node without `@context`. Paths are absolute, e.g. `/en/tours`. */
export function buildBreadcrumbSchema(crumbs: Crumb[], id?: string) {
  return {
    "@type": "BreadcrumbList",
    ...(id ? { "@id": id } : {}),
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${SITE}${c.path}`,
    })),
  };
}

export function breadcrumbDocument(crumbs: Crumb[]) {
  return { "@context": "https://schema.org", ...buildBreadcrumbSchema(crumbs) };
}

/**
 * CollectionPage + BreadcrumbList for a listing page (tours, blog,
 * destinations, guides, events, news). Those 36 pages shipped with no
 * structured data at all while every detail page under them had some, so
 * nothing told search engines what the index pages list. Item paths must be
 * the localised URLs the page links to, never English slugs that redirect.
 */
export function collectionPageDocument(opts: {
  lang: string;
  path: string;
  name: string;
  description?: string;
  items?: Crumb[];
}) {
  const url = `${SITE}${opts.path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#page`,
        url,
        name: opts.name,
        ...(opts.description ? { description: opts.description } : {}),
        inLanguage: opts.lang,
        ...(opts.items?.length
          ? {
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: opts.items.length,
                itemListElement: opts.items.map((it, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  url: `${SITE}${it.path}`,
                  name: it.name,
                })),
              },
            }
          : {}),
      },
      buildBreadcrumbSchema([
        { name: "Marrakech Eco Tours", path: `/${opts.lang}` },
        { name: opts.name, path: opts.path },
      ]),
    ],
  };
}

/**
 * AggregateOffer spanning a tour's whole per-person price ladder.
 *
 * A plain `Offer` carrying `tour.price` quotes the SOLO rate — the most
 * expensive per-person figure a tour has. That was defensible while the pages
 * advertised "From EUR650", but the meta descriptions now lead with the group
 * rate ("From EUR260 pp for 6+"), and a single `price` cannot be true of both.
 * Google cross-checks structured-data prices against the visible page, so the
 * node has to describe the RANGE the page actually sells, not one end of it.
 *
 * `lowPrice` therefore comes from lowestGroupPrice() — the same helper the
 * booking sidebar and the listing cards use — so schema, card and sidebar can
 * never disagree. Listing cards previously showed tour.price and advertised
 * EUR1,800 for a trek a group of five pays EUR695 for; that bug is the reason
 * lowestGroupPrice() exists, and reading tour.price here would reintroduce it
 * in the one place a human reviewer never sees.
 *
 * Prices arrive already converted to the display currency: callers pass the
 * output of priceIn(), because the ladder is stored in USD and shown in EUR.
 */
export function buildAggregateOffer(opts: {
  low: number;
  high: number;
  currency: string;
  url: string;
  validUntil: string;
  /** Group size that unlocks `low`; omitted when the ladder is flat. */
  minPeople?: number;
  /**
   * A set-date departure with a finite seat count. Emits
   * schema.org/LimitedAvailability plus `inventoryLevel`, which is what makes
   * "limited seats" a machine-readable claim rather than page copy Google
   * cannot verify. Only pass this when the seat cap is real — the availability
   * enum is a factual assertion about stock, and a permanent
   * LimitedAvailability on an uncapped tour is the structured-data equivalent
   * of a fake countdown timer.
   */
  seatsTotal?: number;
  /**
   * The undiscounted rate, in the same display currency as `low`/`high`. Emits
   * a strike-through reference price. Only legitimate when this price is
   * genuinely charged outside the promotion: the EU Omnibus Directive requires
   * a "was" figure to be a real prior price, and Google's structured-data spam
   * policy treats an invented anchor as misleading markup.
   */
  listPrice?: number;
  /**
   * How many per-person rates the ladder has (groupPriceTiers().length): each
   * group-size tier is a separate price the booking box shows. Google lists
   * offerCount as recommended for AggregateOffer and flagged its absence in
   * Search Console (Product snippets, 2026-10-06).
   */
  offerCount?: number;
}) {
  const { low, high, currency, url, validUntil, minPeople, seatsTotal, listPrice, offerCount } = opts;

  // Shared by both branches so a seat-capped tour cannot advertise InStock in
  // one shape and LimitedAvailability in the other.
  const availability = seatsTotal
    ? "https://schema.org/LimitedAvailability"
    : "https://schema.org/InStock";
  const inventory = seatsTotal
    ? { inventoryLevel: { "@type": "QuantitativeValue", value: seatsTotal, unitCode: "IE" } }
    : {};
  // priceSpecification carries the pre-discount figure. Rich results render it
  // as a strike-through; omitted entirely when there is no real list price, so
  // an undiscounted tour never implies one.
  const reference =
    listPrice && listPrice > low
      ? {
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            priceType: "https://schema.org/ListPrice",
            price: String(listPrice),
            priceCurrency: currency,
          },
        }
      : {};
  // A flat ladder (shared seats, or a single-tier tour) has nothing to
  // aggregate. Emitting AggregateOffer with lowPrice === highPrice is legal but
  // tells Google nothing, so fall back to the simpler node it understands best.
  if (low === high) {
    return {
      "@type": "Offer",
      price: String(low),
      priceCurrency: currency,
      priceValidUntil: validUntil,
      availability,
      url,
      ...inventory,
      ...reference,
    };
  }
  return {
    "@type": "AggregateOffer",
    lowPrice: String(low),
    highPrice: String(high),
    ...(offerCount && offerCount > 1 ? { offerCount } : {}),
    priceCurrency: currency,
    priceValidUntil: validUntil,
    availability,
    url,
    ...inventory,
    ...reference,
    // eligibleQuantity states the group size that unlocks lowPrice, so the
    // "for 6+" qualifier in the meta description is machine-readable too. IE is
    // the UN/CEFACT code for "count of persons".
    ...(minPeople ? { eligibleQuantity: { "@type": "QuantitativeValue", minValue: minPeople, unitCode: "IE" } } : {}),
  };
}

/**
 * Review nodes for a Product, from genuine named travellers.
 *
 * WHY THERE IS NO aggregateRating HERE, deliberately.
 *
 * `tour.rating` and `tour.reviewCount` exist in lib/tours.ts but are marked
 * @deprecated placeholders: they sum to ~2,276 across the catalogue against
 * 122 real TripAdvisor reviews. Emitting them as AggregateRating would be
 * invented review markup — a Google structured-data spam violation, and a
 * false claim to a customer deciding whether to pay us. The REAL business-wide
 * rating is TripAdvisor's, and Google forbids marking up ratings from other
 * websites, so since 2026-09-28 it is not structured data anywhere; repeating
 * it per-product would also assert that all 122 reviews were for each tour.
 *
 * What IS legitimate is the individual `Review`. Google accepts Review nodes
 * on a Product without an aggregate, and the three reviews in lib/reviews.ts
 * are real, named, dated and already RENDERED on the page by BookingSidebar —
 * which is Google's hard requirement: markup must reflect visible content.
 *
 * Attribution is by `tourSlug`, never by keyword. reviewsForTour() matches
 * loosely on purpose so a pull-quote can appear on a related trip, and that is
 * fine for a visible quote clearly labelled with the tour its author took. It
 * is NOT fine for schema, where a Review node asserts this person reviewed
 * THIS product: keyword matching attaches Marco B. to eleven desert tours, and
 * plain string containment resolves his "3-Day Sahara Desert Tour" to
 * merzouga-3day-agadir — a trip from a different city that he never took.
 *
 * Returns undefined when nothing matches, so the caller spreads nothing rather
 * than emitting an empty `review: []` that says the product has no reviews.
 */
export function buildReviewNodes(
  reviews: { name: string; country: string; rating: number; tourSlug: string | null; date: string; text: string; writtenOn: "tripadvisor" | "google" | "direct" }[],
  tourSlug: string,
) {
  // Reviews first written on Tripadvisor or Google are shown to visitors (with
  // each guest's permission) but never marked up: Google forbids review markup
  // for reviews collected on another site.
  const mine = reviews.filter((r) => r.tourSlug === tourSlug && r.writtenOn === "direct");
  if (!mine.length) return undefined;
  return mine.map((r) => ({
    "@type": "Review",
    reviewRating: {
      "@type": "Rating",
      ratingValue: String(r.rating),
      bestRating: "5",
      worstRating: "1",
    },
    author: { "@type": "Person", name: r.name },
    reviewBody: r.text,
    // `date` is a human label like "March 2025"; datePublished expects ISO
    // 8601, and a date Google cannot parse is dropped silently. Emitting the
    // month as YYYY-MM is valid ISO 8601 and is honest about the precision we
    // actually have — inventing a day would be a fabricated fact.
    ...isoMonth(r.date),
  }));
}

/** "March 2025" -> { datePublished: "2025-03" }. Omitted when unparseable. */
function isoMonth(label: string): { datePublished?: string } {
  const MONTHS = [
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december",
  ];
  const m = label.trim().toLowerCase().match(/^([a-z]+)\s+(\d{4})$/);
  if (!m) return {};
  const idx = MONTHS.indexOf(m[1]);
  if (idx < 0) return {};
  return { datePublished: `${m[2]}-${String(idx + 1).padStart(2, "0")}` };
}
