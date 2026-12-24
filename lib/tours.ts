import type { Faq } from "@/lib/seo/types";

export type Difficulty = "easy" | "moderate" | "challenging" | "expert";
export type Category =
  | "trekking"
  | "hiking"
  | "desert"
  | "cultural"
  | "day-tours";

export type Origin = "marrakech" | "agadir" | "casablanca";

export interface ItineraryDay {
  day: number;
  title: string;
  description: string;
  /** Key geographic stop for this day, plotted on the tour map and connected
   *  into the route line. Optional: days without a distinct location (e.g. a
   *  summit-and-return day) can omit it, and tours with no stops fall back to
   *  the single meetingPoint marker. Coordinates must be real, verified places. */
  stop?: { name: string; lat: number; lng: number };
  /**
   * Waypoints passed through on this day that are not where the day ends.
   *
   * WHY THIS EXISTS. `stop` is one-per-day, so the map could only ever show a
   * day's ENDPOINT. On the Toubkal treks that meant the first pin sat at the
   * refuge, 6.4 km up the valley, and Imlil — the trailhead every walker
   * actually arrives at, leaves the vehicle at, and hires the mule from — was
   * not on the map at all. The route line started in mid-mountain from
   * nowhere.
   *
   * These plot and join into the route line in order, before the day's `stop`.
   * Coordinates must be real, verified places, exactly as for `stop`.
   */
  extraStops?: { name: string; lat: number; lng: number }[];
  /** Real per-day logistics, rendered as chips under the day description. All
   *  optional so a day only shows what actually applies — the itinerary no
   *  longer prints a blanket "meals/transport/accommodation included" on every
   *  day regardless of truth. `meals` is a compact code like "B,L,D" / "B,D";
   *  `stay` is where you sleep that night (omit on the final day). `walking`,
   *  `driving`, `distance`, and `ascent` are short human strings ("6–7 h",
   *  "≈250 km", "+1,000 m"). */
  meals?: string;
  stay?: string;
  walking?: string;
  driving?: string;
  distance?: string;
  ascent?: string;
}

export interface Tour {
  id: string;
  /** Stable identity across every locale. NEVER translate this — it is the key
   *  the locale merge joins on, so a translated `slug` in a locale file silently
   *  matches nothing and that tour falls back to English. To localise the URL,
   *  set `localizedSlug` in the locale file and leave this alone. */
  slug: string;
  /** Optional locale-specific URL segment, set only in lib/tours.<locale>.ts.
   *  When present the tour is served at /<lang>/tours/<localizedSlug> and the
   *  English URL 308s to it (see proxy.ts). Both resolve, so existing backlinks
   *  and inline links inside translated copy keep working. */
  localizedSlug?: string;
  title: string;
  category: Category;
  origin: Origin;
  difficulty: Difficulty;
  duration: string;
  groupSize: string;
  /** Private = your party only, guide/vehicle exclusive to you. Shared = you may
   *  join other travellers. Drives the card badge and the group-size pricing model
   *  (private tours price per booking; shared price per person). Defaults to
   *  "shared" when omitted so existing behaviour is unchanged. */
  tourType?: "private" | "shared";
  /** Optional per-person price tiers: the price each traveller pays once the group
   *  reaches `minPeople`. Larger groups share fixed costs (guide, vehicle), so the
   *  per-person price drops. Tiers must be sorted ascending by minPeople and start
   *  at 1. When omitted, `groupPriceTiers()` derives sensible tiers from `price`. */
  groupPricing?: { minPeople: number; price: number }[];
  /** Smallest bookable group. Tiers below this are dropped, so the page never
   *  quotes a group size that cannot actually be booked. Omit for tours that
   *  take a single traveller. */
  minPeople?: number;
  /** @deprecated Placeholder figures, not a real review corpus — the sum across
   *  tours (~2,276) far exceeds our actual 122 TripAdvisor reviews. Not rendered
   *  and not emitted as schema. Delete once real per-tour reviews exist, or
   *  repopulate from a verified source and reinstate AggregateRating. */
  reviewCount: number;
  /** @deprecated See reviewCount. Display uses TRIPADVISOR.rating instead. */
  rating: number;
  /** Per-person price in EUR, whole euros — the owner's own figure. Other
   *  currencies are converted from it (lib/currency-core.ts). */
  price: number;
  priceMax?: number;
  /**
   * A set-date departure sold as individual seats, rather than a private trip
   * run for whoever books. Presence of this field is what makes a tour a fixed
   * departure; absence keeps every existing tour behaving exactly as before.
   *
   * WHY THIS IS NOT `groupPricing`
   * The ladder assumes we run YOUR group and the per-person cost falls as fixed
   * costs (guide, vehicle) are shared out. A fixed departure inverts that: the
   * seat price is flat because the trip runs regardless, and what varies is how
   * many seats are left. So `price` is the seat price and the ladder is absent.
   *
   * `listPrice` is the rate charged outside a promotion. It exists so a
   * discount can be shown with a real reference price — under the EU Omnibus
   * Directive a struck-through "was" figure must be a price genuinely charged,
   * never an invented anchor. If the discount ever becomes permanent, delete
   * `listPrice` rather than leaving a figure nobody actually pays.
   */
  fixedDeparture?: {
    /** ISO dates (YYYY-MM-DD) this trip departs. */
    dates: string[];
    /** Seats per departure. Emitted as schema.org inventoryLevel. */
    seatsTotal: number;
    /** Undiscounted per-person rate in EUR. Omit when not discounted. */
    listPrice?: number;
  };
  depositAmount: number;
  heroImage: string;
  gallery: string[];
  shortDescription: string;
  description: string;
  highlights: string[];
  includes: string[];
  excludes: string[];
  itinerary: ItineraryDay[];
  meetingPoint: { lat: number; lng: number; name: string };
  featured: boolean;
  isDayTour?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  /** Hand-written Q&A. Renders visibly AND as FAQPage schema — never one
   *  without the other, which is why this is optional rather than synthesised.
   *  Google treats schema with no visible counterpart as a violation. */
  faq?: Faq[];
  /** Optional curated list of blog-post slugs to surface in the tour page's
   *  "Related Guides" section (RelatedGuides). When omitted, guides are matched
   *  automatically by region + category. Flows blog topical authority into the
   *  money page and answers pre-booking questions. */
  relatedPosts?: string[];
  /**
   * Long-form prose for the tour page — the "brief".
   *
   * WHY THIS EXISTS. Measured 2026-09-17 over 90 days of Search Console:
   * blog posts averaged position 19.2 and carried 27,509 impressions, while
   * tour pages averaged position 71.4 on 2,494. Tour pages actually convert
   * BETTER once seen (2.97% CTR against the blog's 1.72%) — they are simply
   * never seen. The structural difference is content volume: a tour entry
   * averages 379 words of copy against 1,000–1,750 in a post, and the
   * thinnest tour pages carry barely 200. `description` is one paragraph and
   * `highlights`/`includes` are sentence fragments; nothing on the page
   * carries indexable prose.
   *
   * WHAT IT IS FOR. Transactional intent — "3 day desert tour from marrakech
   * price", "shared 3 days desert tour from marrakech" — where the searcher
   * wants to book, not read. The blog keeps informational intent ("how much
   * does a morocco desert tour cost"). Writing the same angle in both puts
   * two of our own pages in one auction, so the brief must NOT restate the
   * related post.
   *
   * RULES.
   *   - Every fact must come from this tour's own record: the itinerary
   *     stages, the ladder, what includes/excludes actually say. Never invent
   *     a distance, a price or a camp detail to fill a paragraph. If a figure
   *     is not in the data, leave the sentence out.
   *   - Prices belong in prose as EUR at the rate in currency-core, matching
   *     what the page renders. Quote the ladder, not a single number.
   *   - Plain paragraphs, no headings — this renders inside the overview
   *     column, not as its own article.
   *
   * Optional, and English-first: the locale merge in tours-i18n falls back to
   * the EN value per field, so a tour without a translated brief shows the
   * English one rather than an empty section.
   */
  brief?: string[];
}

export const TOURS: Tour[] = [
  // ─────────────────────────────────────────────
  // MARRAKECH TOURS
  // ─────────────────────────────────────────────
  {
    id: "1",
    slug: "toubkal-summit-trek-4day",
    relatedPosts: ["toubkal-4-day-trek-cost", "toubkal-2-day-vs-4-day-which-trek", "how-hard-is-toubkal-difficulty-guide", "what-to-pack-high-atlas-trek-morocco"],
    title: "4-Day Toubkal Summit Trek from Marrakech",
    category: "trekking",
    origin: "marrakech",
    difficulty: "challenging",
    duration: "4 days / 3 nights",
    groupSize: "1–10 people",
    tourType: "private",
    reviewCount: 48,
    rating: 4.9,
    // Real ladder, not the derived curve: a solo trekker pays for the whole
    // private guide and vehicle, so solo is ~2x the two-person rate rather
    // than the shallow premium groupPriceTiers() would assume.
    // EUR 963 / 586 / 534 / 495 / 469 / 456: +EUR 59 pp per refuge night (2 nights) on 2026-11-13,
    // after the Toubkal refuge raised its prices. Before that, 845 / 468 / 416 / 377 / 351 / 338 after the owner raised Toubkal treks 30% on 2026-10-09
    // (was 650 / 360 / 320 / 290 / 270 / 260).
    groupPricing: [
      { minPeople: 1, price: 963 },
      { minPeople: 2, price: 586 },
      { minPeople: 3, price: 534 },
      { minPeople: 4, price: 495 },
      { minPeople: 5, price: 469 },
      { minPeople: 6, price: 456 },
    ],
    price: 963,
    depositAmount: 193,
    // Real photographs from our own Toubkal departures (in public/gallery),
    // ordered to follow the trek: summit celebration, the Imlil valley start,
    // the ascent, and the summit ridge.
    heroImage: "/gallery/toubkal-summit-guide-thumbs-up.jpg",
    gallery: [
      "/gallery/toubkal-group-snow-ascent.jpg",
      "/gallery/toubkal-predawn-summit-start-crampons.jpg",
      "/gallery/toubkal-summit-ridge-climbers.jpg",
      "/gallery/toubkal-refuge-summer-approach.jpg",
          "/gallery/toubkal-national-park-entrance-sign.jpg",
      "/gallery/toubkal-trail-turquoise-pool-waterfall.jpg",
      "/gallery/toubkal-national-park-peak-clouds.jpg",
      "/gallery/toubkal-refuge-approach-trekkers.jpg",
      "/gallery/toubkal-cirque-meltwater-stream.jpg",
      "/gallery/toubkal-traverse-trekkers-mule.jpg",
      "/gallery/toubkal-valley-trail-trekkers.jpg",
      "/gallery/toubkal-refuge-valley-view.jpg",
],
    shortDescription:
      "Conquer Jbel Toubkal (4,167 m) — the roof of North Africa — through Berber villages and high alpine valleys.",
    description:
      "This 4-day Toubkal summit trek leaves Marrakech for Imlil (1,740 m) and climbs to 4,167 m — the highest peak in North Africa. Our family is from the southern slopes of the High Atlas, where these paths begin. You walk the old mule track up the Mizane Valley past the Sidi Chamharouch shrine to the refuge at 3,207 m, then start for the summit at 5:00 am on day three and reach the top at sunrise. It asks for fitness and a head for long days, not for climbing experience: there is no rope and no technical ground, and your licensed mountain guide has walked this route in every season.",
    highlights: [
      "Summit Jbel Toubkal at 4,167 m — highest peak in North Africa",
      "Sleep in traditional Berber mountain refuges at 3,207 m",
      "Start in the trailhead village of Imlil, deep in the Atlas",
      "Panoramic views spanning Morocco and Algeria",
    ],
    includes: [
      "Professional licensed mountain guide",
      "1 night in an Imlil guesthouse and 2 nights in the mountain refuge",
      "All meals during the trek",
      "Mule porter for group gear",
      "National park entrance fees",
      "Round-trip transfer from Marrakech",
    ],
    excludes: [
      "Travel insurance (mandatory)",
      "Personal trekking equipment",
      "Tips for guide and porter",
      "Crampons and ice axe in winter (rental available)",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Guesthouse",
        walking: "1–2 h",
        driving: "1.5 h",
        stop: { name: "Imlil", lat: 31.1369, lng: -7.9169 },
        title: "Marrakech → Imlil (1,740 m)",
        description:
          "Transfer from Marrakech to Imlil (1h30), the trailhead village for Toubkal. Settle in, meet your guide, and take a short acclimatisation walk through the terraced Berber fields. Welcome dinner.",
      },
      {
        day: 2,
        meals: "B,L,D",
        stay: "Mountain refuge",
        walking: "5 h",
        distance: "≈11 km",
        ascent: "+1,470 m",
        stop: { name: "Toubkal Refuge", lat: 31.063483, lng: -7.937584 },
        title: "Imlil → Toubkal Refuge (3,207 m)",
        description:
          "Trek up the Mizane Valley past the Sidi Chamharouch shrine to the mountain refuge. Afternoon acclimatisation walk above camp. Early sleep before summit day.",
      },
      {
        day: 3,
        meals: "B,L,D",
        stay: "Mountain refuge",
        walking: "6–7 h",
        ascent: "+960 m / −960 m",
        stop: { name: "Jbel Toubkal Summit", lat: 31.060297, lng: -7.915258 },
        title: "Summit Day — Toubkal (4,167 m)",
        description:
          "Pre-dawn start at 5:00 am. Steep ascent via the South Cirque scree. Summit at sunrise. Descent back to refuge for celebratory dinner.",
      },
      {
        day: 4,
        meals: "B",
        walking: "5–6 h",
        driving: "1.5 h",
        stop: { name: "Imlil", lat: 31.1369, lng: -7.9169 },
        title: "Refuge → Imlil → Marrakech",
        description:
          "Morning descent through wildflower meadows. Transfer back to Marrakech. Tour ends mid-afternoon.",
      },
    ],
    faq: [
      { q: "Is the 4-day trek better than the 2-day for a first Toubkal attempt?", a: "For most people, yes. The extra days are spent acclimatising rather than covering more ground, and altitude — not fitness — is the usual reason people struggle near the summit. If you have never been near 4,000 metres, this is the version to book." },
      { q: "What is the accommodation like on this trek?", a: "A mix of village guesthouse and the Toubkal Refuge at 3,207 metres. The refuge is a working mountain hut: shared dormitory rooms, bunks with mattresses and blankets, communal meals and cold nights. Bring a sleeping bag liner, head torch and earplugs." },
      { q: "Do I need to carry my own bag?", a: "Only a daypack with water, layers and a camera. Mules carry the main baggage between stops, which is what makes consecutive big walking days manageable for people who have not trekked at altitude before." },
      { q: "What time does summit day start?", a: "Before dawn. The summit push from the refuge takes around three hours, and an early start means reaching the top for sunrise and getting down before the afternoon weather builds. It is the coldest part of the day, so the warm layer you have been carrying finally earns its place." },
    ],
    meetingPoint: { lat: 31.1369, lng: -7.9169, name: "Imlil Village, Atlas Mountains" },
    brief: [
      "Most first-time climbers struggle on Jbel Toubkal because of altitude, not because of leg strength — and that is exactly what this 4-day itinerary solves. Day one transfers 1.5 hours from Marrakech to Imlil at 1,740 m for a gentle 1 to 2-hour acclimatisation walk and a restful guesthouse night. Day two climbs roughly 11 km and 1,470 m up the Mizane Valley past Sidi Chamharouch to the Toubkal Refuge at 3,207 m (about 5 hours), with a short afternoon walk above the hut to help your body adjust.",
      "Summit day starts at 5:00 am up the South Cirque scree — 960 m of non-technical ascent to the 4,167 m summit for sunrise, then back down to the refuge for a second night (6 to 7 hours in summer; 8 to 12 hours in snow). Splitting the descent to Imlil onto day four (5 to 6 hours down, then 1.5 hours back to Marrakech) saves your knees from doing the summit and the full 2,430 m drop in one exhausting day.",
      "Unlike the 2-day Toubkal Express, this 4-day trek includes a mule porter for group luggage, so you walk with a daypack only. One night in an Imlil village guesthouse (private bathrooms), two nights in the Toubkal mountain refuge (shared dormitory bunks with mattresses and blankets), all meals during the trek, your licensed High Atlas mountain guide, Toubkal National Park fees and round-trip Marrakech transfers are all included.",
      "Travel insurance is mandatory and personal trekking equipment and optional tips are separate. Snow season on Toubkal runs roughly November to April: crampons and an ice axe are not included and can be rented in Imlil before heading up. If you have never walked near 4,000 m before, this 4-day private trek (1 to 10 people) gives you a far better margin of safety and enjoyment than the 2-day rush.",
    ],
    seoTitle: "4-Day Toubkal Summit Trek from Marrakech",
    seoDescription: "Summit Jbel Toubkal (4,167 m) with licensed Berber guides. Mule support, mountain refuges. From €456 pp for 6+. Free cancellation 14 days.",
    featured: true,
  },
  {
    id: "2",
    slug: "sahara-3day-marrakech",
    relatedPosts: ["3-day-sahara-tour-cost-marrakech", "3-day-vs-4-day-sahara-tour-marrakech", "how-many-days-sahara-desert-morocco", "marrakech-to-merzouga-route-guide", "agafay-vs-merzouga-vs-zagora", "stairway-to-heaven-land-art-erfoud", "what-to-pack-desert-tour-morocco", "sahara-desert-morocco-what-to-expect", "morocco-desert-camp-what-its-really-like", "morocco-desert-in-winter-guide", "morocco-desert-tour-older-travellers", "morocco-film-locations-tour"],
    title: "Marrakech to Merzouga — 3-Day Desert Tour",
    category: "desert",
    origin: "marrakech",
    difficulty: "easy",
    duration: "3 days / 2 nights",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 124,
    rating: 4.8,
    // The owner's EUR ladder: 690 / 380 / 320 / 295 / 260 / 230 per person,
    // flat from six up. Stored as those euro figures (lib/currency-core.ts).
    price: 690,
    depositAmount: 138,
    // Priced per exact group size, mirroring how these trips are quoted.
    // NOT flat brackets: flattening 2–3 and 4–5 to one rate made four
    // people total less than three (€1,172 vs €1,176), so a trio was
    // better off booking a phantom fourth. Per-size tiers never invert.
    // The 1→2 drop is steep because the vehicle and driver-guide cost the
    // same either way; only camp, meals and fees scale per head.
    //
    // 8, 9, 11, 12 and 13 are interpolated rather than taken from the source
    // table, which publishes flat 7–9 / 10–13 / 14–17 bands. Those bands
    // invert: at −20% a party of 9 totals €1,764 while 10 totals €1,720, so
    // nine travellers save by booking a phantom tenth — the exact fault this
    // per-size ladder exists to avoid. Filling the gaps keeps the total
    // strictly rising across 1–17.
    groupPricing: [
      { minPeople: 1, price: 690 },
      { minPeople: 2, price: 380 },
      { minPeople: 3, price: 320 },
      { minPeople: 4, price: 295 },
      { minPeople: 5, price: 260 },
      { minPeople: 6, price: 230 },
    ],
    heroImage:
      "/gallery/blog-hero-sahara-dunes-golden.jpg",
    gallery: [
      "/gallery/category-hero-medina-doorway.jpg",
      "/gallery/blog-what-to-pack-desert-tour-morocco.jpg",
      "/gallery/blog-how-much-does-a-morocco-desert-tour-cost.jpg",
      "/gallery/blog-marrakech-to-fes-road-trip-guide.jpg",
      "/gallery/camel-caravan-sunset-riders.jpg",
      "/gallery/camp-cook-preparing-vegetables.jpg",
    ],
    shortDescription:
      "Ride camels into the golden Erg Chebbi dunes and sleep under a million stars in a traditional Berber desert camp.",
    description:
      "Three days from Marrakech to the Sahara and back, on a loop rather than an out-and-back. Cross the High Atlas by the Tizi n'Tichka, stop at the UNESCO Ksar of Aït Ben Haddou, sleep in the Dades Gorges, walk the Todra canyon, then ride camels into Erg Chebbi as the sun melts into the dunes. The return runs west through Alnif and Tazarine — fossil country, and far quieter than the road you came in on.",
    highlights: [
      "Camel trek into Erg Chebbi dunes at sunset",
      "Overnight in a luxury Berber desert camp",
      "Stargazing with no light pollution at all",
      "Sandboarding on the big dunes",
      "Aït Ben Haddou UNESCO World Heritage Ksar",
      "Dades Gorges and the Todra canyon on the way out",
      "A different road home via Alnif and Tazarine — no backtracking",
    ],
    includes: [
      "Private 4x4 transport throughout",
      "Sunset camel ride",
      "1 night desert camp (dinner + breakfast)",
      "1 night hotel or kasbah in the Dades Gorges (dinner + breakfast)",
      "Experienced desert guide",
    ],
    excludes: [
      "Lunches",
      "Personal expenses and tips",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Hotel / Kasbah",
        driving: "≈7 h",
        distance: "≈340 km",
        stop: { name: "Dades Gorges", lat: 31.51, lng: -5.9424 },
        title: "Marrakech → Aït Ben Haddou → Dades Gorges",
        description:
          "Depart Marrakech at 7:00 am and cross the Tizi n'Tichka pass (2,260 m) through the High Atlas. Visit the UNESCO Ksar of Aït Ben Haddou — the Game of Thrones and Gladiator kasbah, and the most-filmed location in Africa — then continue past Ouarzazate, Morocco's film capital, and along the Valley of a Thousand Kasbahs. Night in the Dades Gorges.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Desert camp",
        driving: "≈5 h",
        distance: "≈300 km",
        stop: { name: "Erg Chebbi, Merzouga", lat: 31.138236, lng: -3.970775 },
        title: "Dades → Todra Gorge → Erfoud → Erg Chebbi",
        description:
          "Morning in the Todra Gorge, where the canyon walls narrow to 10 m and rise 300 m. Continue via Erfoud to Merzouga, arriving mid-afternoon. Camel trek into the Erg Chebbi dunes at sunset, then dinner and Gnawa drumming at camp.",
      },
      {
        day: 3,
        meals: "B",
        driving: "≈9 h",
        distance: "≈560 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Erg Chebbi → Alnif → Tazarine → Ouarzazate → Marrakech",
        description:
          "Sunrise over the dunes and a return camel ride to breakfast. Drive west on the desert road through Alnif and Tazarine — fossil country, far quieter than the main route — then Ouarzazate and back over the Tizi n'Tichka. Arrive Marrakech in the evening.",
      },
    ],
    faq: [
      { q: "Why does this trip take three days?", a: "Because Merzouga and the Erg Chebbi dunes are on the far side of the Atlas. Three days is what the distance requires — anything shorter either goes somewhere that is not the real Sahara, or spends almost all of it driving." },
      { q: "What do we see on the drive?", a: "The route crosses the Tizi n'Tichka pass and takes in Aït Ben Haddou and the gorge country, so the journey carries its own sights rather than being time lost getting somewhere. The driving is broken into stages with stops rather than done in one push." },
      { q: "What is the night in the desert camp like?", a: "Beds with blankets in a tent, dinner together, and complete quiet once the camp settles for the night. The dunes are genuinely dark, which is why most people remember the night sky rather than the camel ride. Bring a warm layer — desert nights get cold outside summer. For the full picture, see [what a Sahara desert camp is actually like](/en/blog/morocco-desert-camp-what-its-really-like)." },
      { q: "Do I have to ride a camel?", a: "No. The camel leg into the camp is short and optional, and walking that stretch instead is common enough that the guides expect it. All the real distance is covered by vehicle." },
      { q: "How much driving is there each day?", a: "Day one is the long one: roughly six to seven hours from Marrakech over the Tizi n'Tichka pass at 2,260 m, broken by stops at Aït Ben Haddou and lunch. Day two is gentler, around four to five hours through the gorge country to Merzouga. Day three is the return leg, and the longest single stretch — we take the western road through Alnif and Tazarine, which is quieter than the way you came in." },
      { q: "What are the toilet and shower facilities like at the camp?", a: "On this private tour your tent has its own bathroom, with a toilet and a hot shower with running water. Water pressure in the middle of the Erg is modest, but it is a proper hot shower rather than a bucket. Our [guide to what a desert camp is actually like](/en/blog/morocco-desert-camp-what-its-really-like) covers the tents, the bathrooms and the food in detail." },
      { q: "Can I charge my phone in the desert?", a: "Yes. The camp has electricity, so phones and camera batteries charge, and there is Wi-Fi — slow out in the dunes, but fine for messages and photos." },
      { q: "What happens to my main luggage?", a: "It stays in the 4x4. You only carry a small daypack on the camel leg into the camp, so pack an overnight layer, a torch and anything you need before morning into that bag. The vehicle is with our driver throughout." },
      { q: "How cold does it get at night?", a: "Colder than people expect. Spring and autumn nights in the dunes sit around 12–18 °C; in December and January they can drop to near freezing. The camp provides blankets, but bring a warm layer for the evening — the temperature falls fast once the sun goes down. If you are travelling between December and February, our [winter desert guide](/en/blog/morocco-desert-in-winter-guide) has the real temperatures and a packing list." },
      { q: "Is this suitable for children?", a: "Yes, and families book it regularly. The camel ride is short and optional, the walking is minimal, and the itinerary is graded easy. The long driving days are the real consideration with young children rather than anything about the desert itself." },
      { q: "What time do we leave and get back?", a: "We pick you up at your hotel or riad in Marrakech at 7:00 am on day one. Day three is the longest drive of the trip, about 9 hours through Alnif, Tazarine and Ouarzazate, and you are back at your accommodation in Marrakech in the evening." },
      { q: "What is not included?", a: "Lunches and drinks, personal expenses and tips. Included are private transport with pick-up and drop-off at your Marrakech accommodation, dinner and breakfast on both nights, the hotel night in the Dades Gorges, the night at the desert camp, the sunset camel ride and your desert guide." },
      { q: "How do I book, and what if I need to cancel?", a: "Send an enquiry from this page or message us on WhatsApp; we confirm availability before you pay anything. A deposit of 20% of the tour price secures your dates, and the balance is paid on the first day in cash (euros, dirhams, US dollars or British pounds) or by a bank transfer that has reached us beforehand. We do not take cards. Cancellation is free up to 14 days before departure; after that the fee is 50% of the total, and a no-show is charged in full." },
      { q: "Is there a cheaper shared version of this tour?", a: "Yes. Our [shared 3-day Merzouga tour](/en/tours/shared-merzouga-3day-marrakech) follows the same route in an air-conditioned minibus of up to 16 people on a fixed timetable, for €120 each from two people or €160 alone. The private tour costs more per person, but you have your own vehicle and driver-guide, stop where you like and sleep in a tent with its own bathroom. Our guide to [private and shared desert tours](/en/blog/private-vs-shared-desert-tour-morocco) compares the two." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    brief: [
      "Three days is the minimum time needed to cross the High Atlas and reach the tall sand dunes of Erg Chebbi at Merzouga without turning the whole trip into a non-stop drive. You leave Marrakech at 7:00 am over the Tizi n'Tichka pass at 2,260 m, stop at the UNESCO ksar of Aït Ben Haddou and pass Ouarzazate before reaching the Dades Gorges (about 340 km and 7 hours of driving, broken by scenic stops). Day two is easier at roughly 300 km and 5 hours, taking in the 300 m cliffs of the Todra Gorge and Erfoud before arriving in Merzouga for the sunset camel ride.",
      "The return leg on day three is the longest stretch in the vehicle — roughly 560 km and 9 hours — but instead of retracing the Dades road, the loop runs west through Alnif, Tazarine and Ouarzazate so you see new desert country on the way back to Marrakech. Because the tour is completely private, your driver stops whenever you want photos, coffee or a stretch, and you never wait on another group.",
      "Accommodation is one night in a hotel or kasbah in the Dades Gorges and one night in a permanent Berber desert camp in the Erg Chebbi dunes, with proper beds and private en-suite facilities. Dinner and breakfast are included on both nights, along with private 4x4 transport, the sunset camel ride (optional if you prefer to walk into camp) and your desert guide. Lunches, drinks and optional tips are separate.",
      "Because the tour is private, the price is per person and depends on the size of your group: €690 for one traveller, €380 each for two, €320 for three, €295 for four, €260 for five and €230 each from six people up, for groups of up to 12. The 4x4 and the driver-guide cost the same however many of you there are, which is why the price per person falls as the group grows. Pick-up and drop-off are at your hotel or riad in Marrakech.",
      "The camel ride on day two is timed for sunset, and in the desert that shifts by two hours over the year: at Erg Chebbi the sun goes down at about 17:15 in November and December and about 19:20 in June and July. Sunrise on day three, the reason to be up early, comes at about 5:10 in June and about 7:10 in December and January. All times are Moroccan time, which has stayed on GMT all year since September 2026.",
      "Choose this 3-day private circuit if you want the classic Merzouga dunes on a tight schedule and do not mind a full driving day on the way home. If you are travelling with young children or prefer to cap every driving day at around five hours by adding an overnight stop in Ouarzazate, the 4-day Marrakech Desert Grand Tour follows the same dunes at a gentler pace.",
    ],
    seoTitle: "3-Day Sahara Tour: Marrakech to Merzouga",
    seoDescription: "Camel trek into Erg Chebbi, overnight Berber camp, Aït Ben Haddou & Todra Gorge. Private 4x4, licensed guides. From €230 pp for 6+.",
    featured: true,
  },
  {
    id: "3",
    slug: "ourika-valley-day-hike",
    relatedPosts: ["ourika-valley-day-trip-marrakech", "best-day-trips-from-agadir", "marrakech-medina-complete-guide"],
    title: "Marrakech to Ourika Valley — Day Hike",
    category: "day-tours",
    origin: "marrakech",
    difficulty: "easy",
    duration: "1 day",
    groupSize: "1–15 people",
    tourType: "private",
    reviewCount: 203,
    rating: 4.7,
    // The owner's EUR ladder, quoted 2026-09-27: 105 / 86 / 76 / 69 / 65 / 58
    // per person, flat from six up. Stored as those euro figures.
    groupPricing: [
      { minPeople: 1, price: 105 },
      { minPeople: 2, price: 86 },
      { minPeople: 3, price: 76 },
      { minPeople: 4, price: 69 },
      { minPeople: 5, price: 65 },
      { minPeople: 6, price: 58 },
    ],
    price: 105,
    // 22% of the solo price, the rate the booking guide states: €23.
    depositAmount: 21,
    heroImage:
      "/gallery/tours-ourika-valley-day-hike.jpg",
    gallery: [
      "/gallery/category-hero-desert-caravan.jpg",
      "https://images.unsplash.com/photo-1568241360857-e23e825c4e08?w=1200&q=85",
      "https://images.unsplash.com/photo-1597823262196-cc7e878d73ce?w=1200&q=85",
      "/gallery/ourika-valley-cascade-cafe.jpg",
    ],
    shortDescription:
      "A full-day hike through walnut groves, Berber villages, and mountain streams just 45 minutes from Marrakech.",
    description:
      "The Ourika Valley is a world apart from the city — terraced fields cling to red rock hillsides, Berber women weave carpets outside their homes, and mountain streams rush between the paths. Perfect for families and first-time hikers. The Setti Fatma waterfalls at the head of the valley are the highlight.",
    highlights: [
      "Hike to the Setti Fatma waterfalls (7 cascades)",
      "Walk through Berber villages rarely visited by tourists",
      "Swim in natural mountain pools",
      "Traditional Berber lunch with a local family",
    ],
    includes: [
      "Certified hiking guide",
      "Round-trip transport from Marrakech",
      "Traditional Berber lunch",
      "Mineral water throughout",
    ],
    excludes: ["Personal hiking gear", "Tips"],
    itinerary: [
      {
        day: 1,
        meals: "L",
        walking: "3–4 h",
        driving: "≈1 h each way",
        distance: "≈65 km each way",
        title: "Full Day — Ourika Valley",
        description:
          "Depart Marrakech at 8:30 am. Begin hiking at 9:30 am through villages and terraced fields. Swim at the waterfalls. Traditional Berber lunch. Return to Marrakech by 5:00 pm.",
      },
    ],
    faq: [
      { q: "Is this hike suitable for families and beginners?", a: "Yes. It is graded easy and built for first-time hikers and families — the route follows valley paths up to the Setti Fatma waterfalls rather than any real climb. Children comfortable on uneven ground manage it well." },
      { q: "What does the price include?", a: "A certified hiking guide, round-trip transport from Marrakech, a traditional Berber lunch with a local family, and mineral water throughout. Personal hiking gear and tips are not included." },
      { q: "Can you swim in the valley?", a: "Yes — there are natural mountain pools along the way, so bring swimwear in warm weather. The seven Setti Fatma cascades at the head of the valley are the highlight." },
      { q: "How large is the group?", a: "Between 2 and 15 people, and the tour is private — the group is your own party, so you walk only with the people you booked with. The price per person falls as the group grows." },
    ],
    meetingPoint: { lat: 31.3489, lng: -7.7411, name: "Ourika Valley, High Atlas" },
    brief: [
      "Only about 65 km and an hour's drive south of Marrakech, the Ourika Valley is the quickest way to trade city heat and traffic for High Atlas streams, walnut groves and Berber villages. You leave Marrakech at 8:30 am, start walking around 9:30 am with a certified local hiking guide, and return to the city by roughly 5:00 pm.",
      "The hike lasts 3 to 4 hours at an easy grade, linking red-earth hillside villages, terraced fields and the Setti Fatma waterfalls at the head of the valley. In warm weather you can cool off in natural mountain pools along the stream. Because it stays on valley trails rather than high passes, it suits families, first-time hikers and mixed-ability groups of 1 to 15 people.",
      "Private round-trip transport from Marrakech, your certified hiking guide, a traditional Berber lunch with a local family and mineral water throughout the day are all included. Personal hiking gear (sturdy grip shoes help on damp rocks near the waterfalls) and optional tips are separate.",
      "Pick Ourika if you want a full day of fresh mountain air and real village walking without spending five hours in a car. If you would rather sleep overnight in the mountains and cross a proper High Atlas pass, look at our 2-day Azzaden Valley trek; if you want Morocco's tallest waterfall with shorter walking, choose Ouzoud.",
    ],
    seoTitle: "Private Ourika Valley Day Trip",
    seoDescription:
      "Hike to the Setti Fatma waterfalls through Berber villages and mountain streams, just 45 minutes from Marrakech. From €58 pp for 6+.",
    featured: true,
  },
  {
    id: "4",
    slug: "ouzoud-waterfalls-day-trip",
    relatedPosts: ["ourika-valley-day-trip-marrakech", "best-time-to-visit-morocco", "ouzoud-waterfalls-day-trip-cost"],
    title: "Marrakech to Ouzoud Waterfalls — Day Trip",
    category: "day-tours",
    origin: "marrakech",
    difficulty: "easy",
    duration: "1 day",
    groupSize: "1–15 people",
    tourType: "private",
    reviewCount: 167,
    rating: 4.8,
    // Ladder set by the owner on 2026-10-20, replacing the scaled estimate
    // (75/38/30/27/25/22) that left a private six-person day at €22 each.
    groupPricing: [
      { minPeople: 1, price: 79 },
      { minPeople: 2, price: 62 },
      { minPeople: 3, price: 56 },
      { minPeople: 4, price: 46 },
      { minPeople: 5, price: 39 },
      { minPeople: 6, price: 35 },
    ],
    price: 79,
    // 20% of the solo price.
    depositAmount: 16,
    heroImage:
      "/gallery/tours-ouzoud-waterfalls-day-trip.jpg",
    gallery: [
      "/gallery/tours-ouzoud-waterfalls-day-trip.jpg",
    ],
    shortDescription:
      "Morocco's most spectacular waterfalls — 110 m of cascading water, wild Barbary macaques, and a stunning gorge.",
    description:
      "At 110 metres, the Ouzoud Falls are the highest waterfalls in North Africa. The mist-soaked gorge is home to troops of wild Barbary macaques, rainbow-framed pools at the base, and traditional mill houses still grinding argan. It is a private day trip from Marrakech, about 2.5 hours each way, in your own vehicle with your own guide, and completely worth it.",
    highlights: [
      "The Ouzoud Falls — 110 m cascade, highest in North Africa",
      "Wild Barbary macaques in their natural habitat",
      "Optional boat ride at the base of the falls (paid on the spot)",
      "Traditional watermill visit",
      "Scenic gorge walk with local guide",
    ],
    includes: [
      "Round-trip transport from Marrakech",
      "Certified guide",
      "Mineral water",
    ],
    excludes: ["Lunch", "Boat ride at the falls (about 20–30 MAD per person, paid on the spot)", "Tips", "Personal purchases"],
    itinerary: [
      {
        day: 1,
        walking: "2–3 h",
        driving: "≈2.5 h each way",
        distance: "≈150 km each way",
        title: "Full Day — Ouzoud Waterfalls",
        description:
          "Depart Marrakech at 7:30 am. Arrive Ouzoud by 10:00 am. Guided walk to the falls, gorge trail, optional boat ride, macaque spotting. Free time for lunch. Return to Marrakech by 6:00 pm.",
      },
    ],
    faq: [
      { q: "How much walking is involved at Ouzoud?", a: "Not much — it is an easy day. The main effort is the walk down into the gorge to the base of the 110 m falls and back up, which most people manage at their own pace." },
      { q: "Is lunch included?", a: "No. Lunch is not included, though there are restaurants overlooking the falls. The price covers round-trip transport from Marrakech, a certified guide and mineral water. The boat ride at the falls is extra, about 20–30 dirhams per person, paid on the spot." },
      { q: "Will we see the wild monkeys?", a: "Ouzoud has a resident colony of wild Barbary macaques around the upper falls, and sightings are common, though as wild animals they are never guaranteed." },
      { q: "How big is the group?", a: "Between 2 and 15 people, and the trip is private — the group is your own party, so you travel only with the people you booked with. The price per person falls as the group grows." },
    
      { q: "Is there a boat ride at Ouzoud Falls?", a: "Yes, though it is not included in the price: the boats are run by local boatmen and cost about 20–30 dirhams per person, paid on the spot. Small wooden boats run across the pool at the foot of the cascades and take you close enough to feel the spray — it is short, it is the best view of the falls from below, and it is the moment most people photograph. You reach it on the gorge trail that descends from the top." },
    ],
    meetingPoint: { lat: 32.0152, lng: -6.7189, name: "Ouzoud Falls, Middle Atlas" },
    brief: [
      "At 110 m, Ouzoud is the highest waterfall in North Africa — a triple cascade dropping into a red-rock Middle Atlas gorge roughly 150 km northeast of Marrakech. You depart Marrakech at 7:30 am and reach the upper gorge around 10:00 am (about 2.5 hours each way), arriving before the midday tour buses crowd the viewpoints and returning to Marrakech by about 6:00 pm.",
      "Once at the falls, your certified local guide leads a 2 to 3-hour easy walk along the olive-shaded gorge trails to the base of the cascades, past traditional watermills and areas where wild Barbary macaques gather in the upper trees. The wooden boats crossing the misty pool below the 110 m drop give the closest view of the falls from the water; the crossing is optional and paid on the spot, about 20–30 dirhams per person.",
      "Round-trip private transport from Marrakech for your party of 1 to 15 people, your certified guide and mineral water are included. Lunch is not included so you can pick whichever terraced restaurant overlooking the cascades suits you, and the optional boat ride, tips and personal purchases are separate.",
      "Choose the private departure if you want to set your own pace at the viewpoints and lunch terraces — and once your group reaches five or more people, private actually works out cheaper per person than our shared Ouzoud day trip. If you want more active mountain hiking and less driving time, look at our Ourika Valley Day Hike instead.",
    ],
    seoTitle: "Private Ouzoud Waterfalls Day Trip",
    seoDescription:
      "Private day trip from Marrakech to the Ouzoud Waterfalls, 110 m high: gorge walk, wild Barbary macaques, your own vehicle and guide. From €35 pp for 6+.",
    featured: false,
  },
  {
    id: "5",
    slug: "agafay-desert-sunset",
    relatedPosts: ["agafay-desert-marrakech-guide", "agafay-vs-merzouga-vs-zagora", "what-to-pack-desert-tour-morocco", "agafay-desert-evening-cost"],
    title: "Marrakech to Agafay Desert — Sunset & Dinner",
    category: "day-tours",
    origin: "marrakech",
    difficulty: "easy",
    duration: "1 day (afternoon–evening)",
    groupSize: "1–20 people",
    tourType: "private",
    reviewCount: 89,
    rating: 4.6,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // day tour. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 186 },
      { minPeople: 2, price: 94 },
      { minPeople: 3, price: 75 },
      { minPeople: 4, price: 67 },
      { minPeople: 5, price: 61 },
      { minPeople: 6, price: 56 },
    ],
    price: 186,
    depositAmount: 37,
    heroImage: "/gallery/agafay-dinner-sunset-long-tables.jpg",
    gallery: [
      "/gallery/agafay-camel-caravan-golden-hour.jpg",
      "/gallery/agafay-fire-show-crowd.jpg",
      "/gallery/agafay-camp-lanterns-evening.jpg",
      "/gallery/agafay-camel-line-ridge.jpg",
      "/gallery/agafay-dining-tent-tables.jpg",
    ],
    shortDescription:
      "The Sahara in 30 minutes — sunset quad biking, camel rides, and a traditional Berber dinner in the Agafay stone desert.",
    description:
      "You don't need three days to feel the desert. The Agafay — a vast lunar landscape of rocky hammada just 30 km from Marrakech — delivers a true Saharan atmosphere at sunset. Quad bike across the plateau, ride a camel to the camp, and sit down to a traditional Berber feast with Atlas Mountain views.",
    highlights: [
      "Quad biking across the Agafay stone desert",
      "Camel ride to the sunset viewpoint",
      "Traditional Berber dinner in a desert camp",
      "Atlas Mountains on the horizon at dusk",
      "Only 30 minutes from Marrakech",
    ],
    includes: [
      "Round-trip transport from Marrakech",
      "1-hour quad biking",
      "Camel ride",
      "Traditional Berber dinner",
      "Mint tea ceremony",
    ],
    excludes: ["Alcoholic drinks", "Tips"],
    itinerary: [
      {
        day: 1,
        meals: "D",
        driving: "30 min each way",
        distance: "≈40 km each way",
        title: "Afternoon in the Agafay Desert",
        description:
          "Pick up from Marrakech at 3:00 pm. Arrive Agafay by 3:30 pm. Quad biking session, camel ride at sunset (5:30–6:30 pm). Traditional Berber dinner under the stars. Return to Marrakech by 10:00 pm.",
      },
    ],
    faq: [
      { q: "What happens on this afternoon-to-evening trip?", a: "You are driven from Marrakech to the Agafay's rocky desert, do an hour of quad biking, take a camel ride, then sit down to a traditional Berber dinner with a mint tea ceremony as the sun sets. It is an easy half-day built around the evening." },
      { q: "Is the Agafay a real sand desert?", a: "No — the Agafay is a rocky, lunar-style hammada about 30 km from Marrakech, not Saharan dunes. Its appeal is a genuine desert atmosphere at sunset within easy reach of the city, without the long drive south." },
      { q: "What is included?", a: "Round-trip transport from Marrakech, one hour of quad biking, a camel ride, a traditional Berber dinner, and the mint tea ceremony. Alcoholic drinks and tips are not included." },
      { q: "Do I need quad-biking experience?", a: "No. The quad session includes basic instruction and is run at an easy pace suitable for first-timers." },
    ],
    meetingPoint: { lat: 31.4969, lng: -8.1073, name: "Agafay Desert, Marrakech Region" },
    brief: [
      "The Agafay is not the Sahara — it is a rocky stone desert (hamada) roughly 40 km and 30 minutes southwest of Marrakech — and being honest about that is why guests love it. You get open lunar hills, golden-hour views back toward the High Atlas peaks and a full camp dinner under the stars without giving up two or three days to cross the mountains.",
      "Pick-up is at 3:00 pm from Marrakech, reaching Agafay around 3:30 pm so you catch the coolest late-afternoon light. The programme pairs a 1-hour quad-biking session across the rocky plateau (suitable for first-timers, with a safety briefing) and a sunset camel ride (roughly 5:30 to 6:30 pm), followed by a traditional Berber dinner and mint tea ceremony at camp before returning to Marrakech by around 10:00 pm.",
      "Everything for the evening is included in one private booking for your party of 1 to 20 people: round-trip private transport from Marrakech, 1 hour of quad biking, the sunset camel ride, traditional Berber dinner and mint tea ceremony. Alcoholic drinks and optional tips are separate.",
      "Choose this private Agafay evening if you want both quad biking and camel riding at your own pace with private transport — especially for couples, families or friend groups celebrating a special night. If you do not need quad biking and want the lowest per-person cost, compare it with our shared Agafay Dinner, Camel Ride & Fire Show.",
    ],
    seoTitle: "Private Agafay Desert Sunset Tour",
    seoDescription: "Experience the Sahara in 30 minutes: quad biking, a sunset camel ride and a Berber dinner in the Agafay stone desert near Marrakech. From €56 pp for 6+.",
    featured: false,
  },
  {
    id: "6",
    slug: "marrakech-medina-cultural-tour",
    relatedPosts: ["marrakech-medina-complete-guide", "haggling-in-moroccan-souks-guide", "what-is-a-riad", "moroccan-mint-tea-ceremony-guide"],
    title: "Marrakech Medina — Cultural Tour",
    category: "cultural",
    origin: "marrakech",
    difficulty: "easy",
    isDayTour: true,
    duration: "Half day (4 hours)",
    groupSize: "1–8 people",
    tourType: "private",
    reviewCount: 97,
    rating: 4.9,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // day tour. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 73 },
      { minPeople: 2, price: 41 },
      { minPeople: 3, price: 36 },
      { minPeople: 4, price: 34 },
      { minPeople: 5, price: 33 },
      { minPeople: 6, price: 31 },
    ],
    price: 73,
    depositAmount: 15,
    heroImage:
      "/gallery/tours-marrakech-medina-cultural-tour.jpg",
    gallery: [
      "/gallery/blog-best-time-to-visit-morocco.jpg",
      "/gallery/blog-how-many-days-do-you-need-in-morocco.jpg",
      "https://images.unsplash.com/photo-1653260137243-2b3daabf9aab?w=1200&q=85",
    ],
    shortDescription:
      "Navigate Marrakech's labyrinthine souks with a local expert — spices, tanneries, artisans, and hidden riad gardens.",
    description:
      "Marrakech's medina is a UNESCO World Heritage site and one of the most vibrant urban labyrinths on earth. Your local guide will take you through the ancient souks, past spice mountains and hand-painted ceramics, into the working tanneries, and finally to a rooftop above the Koutoubia Mosque.",
    highlights: [
      "Djemaa El-Fna square at its most vibrant",
      "Leather tanneries viewed from a private rooftop",
      "Ben Youssef Madrasa — 16th-century Islamic college",
      "Spice souk and argan oil cooperative",
      "Hidden riad garden and traditional mint tea",
    ],
    includes: [
      "Private English/French/Spanish/Arabic guide",
      "Entrance fees to monuments",
      "Traditional mint tea ceremony",
      "4-hour guided walking tour",
    ],
    excludes: ["Lunch", "Shopping and souvenirs", "Tips"],
    itinerary: [
      {
        day: 1,
        walking: "4 h (on foot)",
        title: "Full Medina Immersion",
        description:
          "Start at 9:00 am at the Koutoubia Mosque. Walk through the Mellah, Ben Youssef Madrasa, craft souks, tanneries, and Djemaa El-Fna. Mint tea at a hidden riad. Ends at 1:00 pm.",
      },
    ],
    faq: [
      { q: "Is this a private tour?", a: "Yes. It is a private, half-day (4-hour) guided walk with your own guide, available in English, French, Spanish, or Arabic, so the pace and focus can follow your interests." },
      { q: "What does the tour cover and include?", a: "A 4-hour guided walk through the medina with entrance fees to the monuments visited and a traditional mint tea ceremony included. Lunch, shopping, and tips are not included." },
      { q: "How much walking should I expect?", a: "It is graded easy, but it is a walking tour through the souks and monuments, so wear comfortable shoes. The route can be adjusted to your pace." },
      { q: "How large is the group?", a: "It is private to your party, from 1 to 8 people, and the price per person falls as the group grows: €73 alone, €41 each for two, €36 for three, €34 for four, €33 for five and €31 from six." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Koutoubia Mosque, Marrakech" },
    seoTitle: "Marrakech Medina Guided Walking Tour",
    seoDescription:
      "Explore the UNESCO Marrakech medina with a local guide — leather tanneries, Ben Youssef Madrasa, Djemaa El-Fna, and hidden riad gardens. From €31 pp for 6+.",
    featured: false,
  },
  {
    id: "7",
    slug: "marrakech-to-fes-3day",
    relatedPosts: ["marrakech-to-fes-road-trip-guide", "fes-medina-travel-guide", "morocco-unesco-sites-film-locations", "morocco-desert-camp-what-its-really-like", "how-booking-a-morocco-tour-works"],
    title: "Marrakech to Fes — 3-Day Imperial Cities Tour",
    category: "cultural",
    origin: "marrakech",
    difficulty: "easy",
    duration: "3 days / 2 nights",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 61,
    rating: 4.7,
    // In EUR (see lib/currency-core.ts). Benchmarked against
    // marrakech-desert-trips.com's published 3-day Marrakech to Fes table
    // (verified Aug 2026) and set 10% under it at every bracket.
    price: 1022,
    depositAmount: 204,
    // Priced per exact group size, mirroring how these trips are quoted.
    // NOT flat brackets: flattening 2–3 and 4–5 to one rate made four
    // people total less than three (€1,172 vs €1,176), so a trio was
    // better off booking a phantom fourth. Per-size tiers never invert.
    // The 1→2 drop is steep because the vehicle and driver-guide cost the
    // same either way; only camp, meals and fees scale per head.
    groupPricing: [
      { minPeople: 1, price: 1022 }, // €1022
      { minPeople: 2, price: 572 }, // €572
      { minPeople: 3, price: 490 }, // €490
      { minPeople: 4, price: 446 }, // €446
      { minPeople: 5, price: 418 }, // €418
      { minPeople: 6, price: 374 }, // €374
      { minPeople: 7, price: 356 }, // €356
      { minPeople: 10, price: 321 }, // €321  (raised from €310: the source table inverts here)
      { minPeople: 14, price: 299 }, // €299  (raised from €284: the source table inverts here)
    ],
    heroImage:
      "/gallery/tours-marrakech-to-fes-3day.jpg",
    gallery: [
      "/gallery/tours-marrakech-to-fes-3day.jpg",
      "/gallery/ait-ben-haddou-kasbah-wide.jpg",
      "/gallery/tours-agadir-imperial-cities-6day.jpg",
      "/gallery/fes-medina-dusk-kairaouine-roofs.jpg",
      "/gallery/fes-carpet-shop-stacked-kilims.jpg",
      "/gallery/fes-kairaouine-minaret-lit-dusk.jpg",
    ],
    shortDescription:
      "Two of Morocco's greatest cities in three days — High Atlas pass, Ifrane, cedar forest, and the ancient medina of Fes.",
    description:
      "The road from Marrakech to Fes is one of the most spectacular drives in Africa. Cross the High Atlas via Tizi n'Tichka, stop at the UNESCO Ksar of Aït Ben Haddou, wind through the Middle Atlas cedar forests where wild Barbary macaques roam, and arrive in Fes el-Bali — the world's largest living medieval city.",
    highlights: [
      "Tizi n'Tichka mountain pass (2,260 m)",
      "Aït Ben Haddou UNESCO World Heritage Ksar",
      "Ifrane — Morocco's Alpine village",
      "Cedar Forest of Azrou and Barbary macaques",
      "Fes el-Bali medina and Chouara Tanneries",
    ],
    includes: [
      "Private 4x4 transport throughout",
      "English/French-speaking guide",
      "2 nights in a riad or hotel, depending on availability",
      "Breakfast and dinner daily",
      "All transfers and tolls",
    ],
    excludes: ["Lunches", "Tips", "Return transport from Fes"],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Riad or hotel",
        driving: "≈11 h",
        distance: "≈640 km",
        stop: { name: "Midelt", lat: 32.6842, lng: -4.7322 },
        title: "Marrakech → Tizi n'Tichka → Aït Ben Haddou → Midelt",
        description:
          "Depart at 7:30 am. Ascend the Atlas via Tizi n'Tichka. Visit Aït Ben Haddou. Continue through the Ziz Valley to Midelt for the night.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Riad or hotel",
        driving: "≈4 h",
        distance: "≈220 km",
        stop: { name: "Fes", lat: 34.034653, lng: -5.016193 },
        title: "Midelt → Ifrane → Azrou Cedar Forest → Fes",
        description:
          "Drive through the Middle Atlas. Stop in Ifrane and the cedar forest at Azrou to spot wild Barbary macaques. Arrive Fes by afternoon. Check in to your riad or hotel.",
      },
      {
        day: 3,
        meals: "B",
        stop: { name: "Fes", lat: 34.034653, lng: -5.016193 },
        title: "Fes Medina Full Day",
        description:
          "Guided exploration of Fes el-Bali: Chouara Tanneries, Al-Qarawiyyin University, Medersa Bou Inania, and the labyrinthine souks. Tour concludes in Fes.",
      },
    ],
    faq: [
      { q: "Does this trip end in Fes rather than returning to Marrakech?", a: "Yes. It is a one-way journey from Marrakech to Fes over three days, so return transport from Fes is not included — plan your onward travel from there." },
      { q: "What is included?", a: "Private 4x4 transport throughout, an English/French-speaking guide, two nights in a riad or hotel (which one depends on availability), breakfast and dinner every day, and all transfers and tolls. Lunches and tips are not included." },
      { q: "How demanding is it?", a: "Easy. The distance is covered by private 4x4 with stops along the way, so the effort is limited to short walks at the sights rather than any trekking." },
      { q: "What kind of accommodation is it?", a: "Two nights in a riad (a traditional courtyard guesthouse) or a hotel, depending on availability, with dinner each evening and breakfast each morning." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    seoTitle: "Private 3-Day Marrakech to Fes Tour",
    seoDescription:
      "Drive from Marrakech to Fes via Tizi n'Tichka, Aït Ben Haddou, and the cedar forests of the Middle Atlas. From €299 pp for 14+.",
    featured: false,
  },
  {
    id: "8",
    slug: "mgoun-massif-trek",
    relatedPosts: ["mgoun-massif-trek-cost", "best-multi-day-treks-morocco", "what-to-pack-high-atlas-trek-morocco"],
    brief: [
      "Seven days across the Mgoun massif, which is the part of the High Atlas that trekking traffic never reaches. Day one drives 5 hours to Aït M'hamed and a night with a Berber family. Day two walks through the Aït Bouguemez — the 'Happy Valley' — to camp at Agouti, 2,600 m. Day three crosses the first high pass, Tizi n'Ait Imi at 3,650 m, with 1,050 m of ascent. Day four is a pre-dawn start for the 4,068 m summit of Jbel Mgoun, Morocco's second-highest peak, then down into the Tessaoute gorge.",
      "Days five and six are the reason experienced trekkers pick this over a Toubkal route. Five traverses the red-walled Tessaoute gorge with wild swimming in the river; six exits to Bou Tharar and a night with a village family. Day seven returns to Marrakech through the rose valley, finishing by about 4 pm. Four nights are wild camps, two are with families.",
      "It is graded expert, and the grade is about accumulation rather than technique. No single day requires climbing skill. But it is seven consecutive days at altitude in country with few exit points, and the mule team carries the camp because there is nowhere to restock. Anyone who has done Toubkal comfortably and wants the next thing will find this is genuinely the next thing.",
      "Per person: €1,350 solo, €760 for two, €710 for three, €680 for four, €625 for five and €596 at six, in a group capped at eight. Included are an expert licensed high-mountain guide, every meal for seven days, the mule team, the camps and homestays, and national park fees.",
      "Travel and medical insurance is mandatory here rather than recommended, and you should read that as written: on days three to six you are a long way from a road. Technical mountaineering equipment and tips are not included. If you are weighing this against Toubkal, the honest split is that Toubkal is a summit you can fit into a holiday, and Mgoun is an expedition that becomes the holiday.",
    ],
    title: "Marrakech to Mgoun Massif — 7-Day Traverse",
    category: "trekking",
    origin: "marrakech",
    difficulty: "expert",
    duration: "7 days / 6 nights",
    groupSize: "1–8 people",
    tourType: "private",
    reviewCount: 31,
    rating: 5.0,
    // Real ladder, not the derived curve: a solo trekker pays for the whole
    // private guide, mules and vehicle across seven days, so solo is ~1.8x
    // the two-person rate rather than the shallow premium the curve assumes.
    // EUR 1350 / 760 / 710 / 680 / 625 / 596 at the rate in lib/currency-core.ts.
    groupPricing: [
      { minPeople: 1, price: 1350 },
      { minPeople: 2, price: 760 },
      { minPeople: 3, price: 710 },
      { minPeople: 4, price: 680 },
      { minPeople: 5, price: 625 },
      { minPeople: 6, price: 596 },
    ],
    price: 1350,
    depositAmount: 270,
    heroImage:
      "/gallery/category-hero-mgoun-massif.jpg",
    gallery: [
      "/gallery/blog-anti-atlas-trekking-guide.jpg",
      "/gallery/category-hero-atlas-ridge.jpg",
      "/gallery/high-camp-tents-below-ridge.jpg",
      "/gallery/trek-scramble-gorge-poles.jpg",
    ],
    shortDescription:
      "Morocco's wildest trek — 7 days crossing the remote Mgoun Massif (4,068 m) with no other tourists in sight.",
    description:
      "The Mgoun Massif Traverse is for serious trekkers who want to go beyond the tourist trail. Seven days of remote high-altitude wilderness, crossing passes above 3,600 m, sleeping with Berber families, and summiting Jbel Mgoun — Morocco's second highest peak — with barely another traveller in sight.",
    highlights: [
      "Summit Jbel Mgoun — Morocco's 2nd highest peak at 4,068 m",
      "Completely off the tourist trail",
      "Berber family homestays in remote villages",
      "Tessaoute and Mgoun gorge crossings",
      "7 days of pure high-altitude wilderness",
    ],
    includes: [
      "Expert licensed high-mountain guide",
      "All meals throughout",
      "Mule team for equipment",
      "2 nights with Berber families and 4 nights camping",
      "National park fees",
    ],
    excludes: [
      "Travel and medical insurance (mandatory)",
      "Technical mountaineering equipment",
      "Tips",
    ],
    itinerary: [
      { day: 1, title: "Marrakech → Aït M'hamed", description: "Drive to the trailhead. Meet mule team and crew. First night with a Berber family.", stop: { name: "Aït M'hamed", lat: 31.747, lng: -6.437 }, meals: "L,D", stay: "Village gîte", driving: "5 h" },
      { day: 2, title: "Aït M'hamed → Agouti (2,600 m)", description: "Trek through the Aït Bouguemez 'Happy Valley'. Camp at Agouti.", stop: { name: "Agouti", lat: 31.6372, lng: -6.4889 }, meals: "B,L,D", stay: "Wild camp", walking: "5 h", ascent: "+800 m" },
      { day: 3, title: "Agouti → Tizi n'Ait Imi (3,650 m) → Tarkeddit", description: "First high pass. Breathtaking panoramas. Wild camp at Tarkeddit.", stop: { name: "Tarkeddit", lat: 31.53153, lng: -6.51576 }, meals: "B,L,D", stay: "Wild camp", walking: "6–7 h", ascent: "+1,050 m" },
      { day: 4, title: "Mgoun Summit (4,068 m)", description: "Pre-dawn start. Summit Jbel Mgoun. Descent to the Tessaoute gorge camp.", stop: { name: "Jbel Mgoun Summit", lat: 31.50909, lng: -6.44415 }, meals: "B,L,D", stay: "Wild camp", walking: "7–8 h", ascent: "+420 m / −1,150 m" },
      { day: 5, title: "Tessaoute Gorge Traverse", description: "Walk through the dramatic red-walled gorge. Wild swimming in the river.", stop: { name: "Tessaout Gorge", lat: 31.47, lng: -6.32 }, meals: "B,L,D", stay: "Wild camp", walking: "5–6 h" },
      { day: 6, title: "Gorge Exit → Bou Tharar", description: "Exit the gorge. Night in Bou Tharar village with a local family.", stop: { name: "Bou Tharar", lat: 31.38948, lng: -6.12217 }, meals: "B,L,D", stay: "Guesthouse", walking: "5 h" },
      { day: 7, title: "Bou Tharar → Marrakech", description: "Transfer back to Marrakech via the rose valley. Tour concludes by 4:00 pm.", stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 }, meals: "B", driving: "4 h" },
    ],
    faq: [
      { q: "Is M'Goun harder than Toubkal?", a: "Over a week, yes. We rate this expert against challenging for the Toubkal routes — not because any single day is technical, but because it is seven consecutive days in remote country with fewer places to stop or turn back. Sustained effort rather than a single hard day." },
      { q: "How remote is this trek?", a: "Genuinely remote. The route crosses high country and gorges, passing villages where trekking groups are still uncommon. That is the appeal, and it is also why the route needs a guide who knows the water sources and the weather patterns." },
      { q: "What experience do I need for the M'Goun traverse?", a: "Previous multi-day trekking. This is not a first big walk: you should already know how your body handles consecutive days on rough ground and how you respond to altitude. If you have done Toubkal comfortably, you have a reasonable basis for this." },
    ],
    meetingPoint: { lat: 31.6558, lng: -6.4561, name: "Aït M'hamed, Mgoun Massif" },
    seoTitle: "7-Day Mgoun Massif Trek from Marrakech",
    seoDescription:
      "7-day expert trek across the remote Mgoun Massif — summit Jbel Mgoun (4,068 m) and sleep in Berber family homes. From €596 pp for 6+.",
    featured: false,
  },

  // ─────────────────────────────────────────────
  // AGADIR TOURS
  // ─────────────────────────────────────────────
  {
    id: "9",
    slug: "paradise-valley-agadir",
    relatedPosts: ["paradise-valley-agadir-complete-guide", "paradise-valley-from-agadir", "best-time-to-visit-paradise-valley", "paradise-valley-swimming-guide", "paradise-valley-agadir-cost"],
    title: "Paradise Valley Day Trip from Agadir",
    category: "day-tours",
    origin: "agadir",
    difficulty: "easy",
    duration: "1 day",
    groupSize: "1–15 people",
    tourType: "private",
    reviewCount: 142,
    rating: 4.8,
    // Owner's ladder, 2026-11-20: the old rates plus €30 solo and plus €32
    // per person for every larger party (was 75/38/30/27/25/22). The trip
    // is Paradise Valley only from that date; the Immouzer leg was dropped.
    groupPricing: [
      { minPeople: 1, price: 105 },
      { minPeople: 2, price: 70 },
      { minPeople: 3, price: 62 },
      { minPeople: 4, price: 59 },
      { minPeople: 5, price: 57 },
      { minPeople: 6, price: 54 },
    ],
    price: 105,
    depositAmount: 21,
    heroImage: "/gallery/paradise-valley-rock-pool-swimmers.jpg",
    gallery: [
      "/gallery/paradise-valley-palm-grove-gorge.jpg",
      "/gallery/paradise-valley-riverside-cafe.jpg",
      "/gallery/paradise-valley-canyon-narrows.jpg",
      "/gallery/paradise-valley-trail-into-gorge.jpg",
      "/gallery/blog-paradise-valley-agadir-complete-guide.jpg",
    ],
    shortDescription:
      "A hidden paradise of palm-lined gorges, natural swimming pools, and crystal-clear streams 35 km from Agadir.",
    description:
      "Paradise Valley is one of Morocco's best-kept secrets — a lush palm canyon carved by the Tamraght river just 35 km north of Agadir. Hike between natural rock pools fed by ice-cold mountain springs, swim under overhanging cliffs, and picnic in the shade of towering palm trees. A perfect escape from the beach.",
    highlights: [
      "Natural swimming pools in a palm gorge",
      "Hike through dramatic canyon scenery",
      "Berber lunch in the shade of the palms",
      "Wild palm forest and argan trees",
      "Cool mountain air, zero crowds",
    ],
    includes: [
      "Round-trip transport from Agadir",
      "Certified local guide",
      "Traditional Berber lunch",
      "Mineral water",
    ],
    excludes: ["Personal swimming gear", "Tips"],
    itinerary: [
      {
        day: 1,
        meals: "L",
        walking: "2–3 h",
        driving: "≈1.5 h each way",
        distance: "≈70 km each way",
        title: "Full Day — Paradise Valley",
        description:
          "Depart Agadir at 9:00 am. Arrive Paradise Valley by 10:00 am. Guided gorge hike, swimming in natural pools, Berber lunch under the palms. Return to Agadir by 5:00 pm.",
      },
    ],
    faq: [
      { q: "Will there be water in the pools?", a: "It depends on the season. Levels swing hard: after winter rain the pools are at their best, and after a long dry spell some shrink or disappear. Spring is the most reliable window. We will tell you honestly what the current conditions are before you travel." },
      { q: "Can children do this trip?", a: "Yes, it is one of our more family-friendly day trips. The walk to the main pools is short and straightforward, and the swimming is the point. The jumping rocks are optional and there is plenty to do without them." },
      { q: "How early should we leave?", a: "Early. Paradise Valley is about ninety minutes from Agadir, and arriving before the mid-morning crowd changes the experience considerably — the difference between having a pool largely to yourselves and sharing it." },
    ],
    meetingPoint: { lat: 30.5879, lng: -9.5318, name: "Paradise Valley, Tamraght" },
    seoTitle: "Private Paradise Valley Day Trip",
    seoDescription: "Hidden palm gorge with natural pools 35 km from Agadir. Guided canyon hike, swimming and Berber lunch included. From €54 pp for 6+.",
    featured: true,
  },
  {
    id: "10",
    slug: "sous-massa-national-park",
    relatedPosts: ["souss-massa-national-park-birdwatching-guide", "argan-oil-souss-valley-agadir-guide"],
    title: "Agadir to Souss-Massa National Park — Wildlife Tour",
    category: "day-tours",
    origin: "agadir",
    difficulty: "easy",
    duration: "1 day",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 58,
    rating: 4.7,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // day tour. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 172 },
      { minPeople: 2, price: 88 },
      { minPeople: 3, price: 69 },
      { minPeople: 4, price: 62 },
      { minPeople: 5, price: 56 },
      { minPeople: 6, price: 51 },
    ],
    price: 172,
    depositAmount: 34,
    heroImage:
      "/gallery/tours-sous-massa-national-park.jpg",
    gallery: [
      "/gallery/tours-sous-massa-national-park.jpg",
      "/gallery/atlantic-coast-trek-beach-walkers.jpg",
      "/gallery/atlantic-coast-sea-arch-cliff.jpg",
      "/gallery/atlantic-coast-trek-argan-trail-group.jpg",
      "/gallery/wild-ostrich-souss-massa.jpg",
    ],
    shortDescription:
      "Spot the critically endangered Northern Bald Ibis and flamingos in Morocco's most important wildlife reserve.",
    description:
      "Souss-Massa National Park stretches 70 km of Atlantic coastline and river estuary south of Agadir. It is one of the last refuges of the Northern Bald Ibis — one of the world's rarest birds — and home to flamingos, ospreys, oystercatchers, and African otters. A must for nature lovers.",
    highlights: [
      "Northern Bald Ibis — one of the world's 10 rarest birds",
      "Flamingo colonies on the Massa estuary",
      "Atlantic dunes and coastal trail",
      "Souss River birdwatching from hides",
      "Argan and acacia woodland walk",
    ],
    includes: [
      "Round-trip transport from Agadir",
      "Expert naturalist guide",
      "National park entrance fee",
      "Binoculars provided",
      "Picnic lunch",
    ],
    excludes: ["Personal camera equipment", "Tips"],
    itinerary: [
      {
        day: 1,
        meals: "L",
        walking: "2–3 h",
        driving: "≈1 h each way",
        distance: "≈60 km each way",
        title: "Full Day — Souss-Massa",
        description:
          "Depart Agadir at 8:00 am. Morning session at the Massa estuary for ibis and flamingos. Coastal trail and Atlantic dune walk after lunch. Return to Agadir by 5:00 pm.",
      },
    ],
    faq: [
      { q: "What wildlife might we see?", a: "Souss-Massa is a birdwatching park — it is one of the last strongholds of the northern bald ibis, and flamingos and other waterbirds are common along the estuary. An expert naturalist guide leads the day and binoculars are provided." },
      { q: "Is this suitable for casual visitors, not just birders?", a: "Yes. It is an easy day out combining the estuary, coastline, and park landscapes; the naturalist guide pitches it to the group's interest, so you do not need to be a dedicated birder." },
      { q: "What is included?", a: "Round-trip transport from Agadir, an expert naturalist guide, the park entrance fee, binoculars, and a picnic lunch. Personal camera equipment and tips are not included." },
      { q: "How big is the group?", a: "Between 2 and 12 people, and the tour is private — the group is your own party. Keeping it small is deliberate: the naturalist guide can point out birds and wildlife to everyone." },
    ],
    meetingPoint: { lat: 30.0559, lng: -9.6320, name: "Souss-Massa National Park, Massa" },
    seoTitle: "Souss-Massa National Park Wildlife Day Trip",
    seoDescription:
      "Spot the critically endangered Northern Bald Ibis and flamingos in Morocco's most important wildlife reserve. From €51 pp for 6+.",
    featured: true,
  },
  {
    id: "11",
    slug: "taroudant-day-trip-agadir",
    relatedPosts: ["taroudant-day-trip-from-agadir-guide", "best-day-trips-from-agadir"],
    title: "Agadir to Taroudant — Day Trip",
    category: "cultural",
    origin: "agadir",
    difficulty: "easy",
    isDayTour: true,
    duration: "1 day",
    groupSize: "1–14 people",
    tourType: "private",
    reviewCount: 84,
    rating: 4.6,
    // Operator-set ladder, 2026-10-03.
    groupPricing: [
      { minPeople: 1, price: 169 },
      { minPeople: 2, price: 125 },
      { minPeople: 3, price: 102 },
      { minPeople: 4, price: 89 },
      { minPeople: 5, price: 79 },
      { minPeople: 6, price: 66 },
    ],
    price: 169,
    depositAmount: 34,
    heroImage:
      "/gallery/taroudant-city-gate-walls.jpg",
    gallery: [
      "/gallery/taroudant-city-gate-walls.jpg",
    ],
    shortDescription:
      "The 'grandmother of Marrakech' — ancient rose-red walls, spice souks, and a Berber market untouched by mass tourism.",
    description:
      "Taroudant is what Marrakech was 50 years ago — the full medieval medina experience without the tourist crowds. The 16th-century ochre ramparts are among the best-preserved in Morocco. The tanneries, spice souk, and silver jewellery market are authentic and unhurried. Just 80 km from Agadir.",
    highlights: [
      "16th-century ramparts — best preserved in Morocco",
      "Authentic Berber market and spice souk",
      "Taroudant tanneries (smaller and less crowded than Fes)",
      "Tiout Oasis and kasbah (optional)",
      "Traditional silver Souss jewellery",
    ],
    includes: [
      "Round-trip transport from Agadir",
      "Local expert guide",
      "Rampart walk",
      "Mint tea in a riad",
    ],
    excludes: ["Lunch", "Shopping", "Tips"],
    itinerary: [
      {
        day: 1,
        walking: "2–3 h",
        driving: "≈1 h each way",
        distance: "≈80 km each way",
        title: "Full Day — Taroudant",
        description:
          "Depart Agadir at 8:30 am. Arrive Taroudant by 9:30 am. Guided medina walk, ramparts, souks, and tanneries. Optional Tiout Oasis stop. Return to Agadir by 5:00 pm.",
      },
    ],
    faq: [
      { q: "What is Taroudant known for?", a: "Its intact ramparts — Taroudant is sometimes called 'little Marrakech' for its earthen walls and unhurried souks. The day includes a walk along the ramparts and mint tea in a riad." },
      { q: "What does the trip include?", a: "Round-trip transport from Agadir, a local expert guide, the rampart walk, and mint tea in a riad. Lunch, shopping, and tips are not included." },
      { q: "How strenuous is it?", a: "Easy. It is a relaxed cultural day of walking the walls and old town rather than any hiking." },
      { q: "How large is the group?", a: "Between 2 and 14 people, and the trip is private — the group is your own party, so you travel only with the people you booked with. The price per person falls as the group grows." },
    ],
    meetingPoint: { lat: 30.4702, lng: -8.8773, name: "Taroudant, Souss Valley" },
    seoTitle: "Private Taroudant Day Trip from Agadir",
    seoDescription: "Discover Morocco's best-preserved 16th-century ramparts and Berber markets in Taroudant — 80 km from Agadir, without the tourist crowds. From €66 pp for 6+.",
    featured: false,
  },
  {
    id: "12",
    slug: "agadir-surf-lesson",
    relatedPosts: ["taghazout-surf-guide-morocco", "best-day-trips-from-agadir"],
    title: "Agadir Beach Surf Lesson",
    category: "day-tours",
    origin: "agadir",
    difficulty: "easy",
    duration: "Half day (2–3 hours)",
    groupSize: "1–8 people",
    tourType: "private",
    reviewCount: 211,
    rating: 4.7,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // day tour. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 70 },
      { minPeople: 2, price: 36 },
      { minPeople: 3, price: 28 },
      { minPeople: 4, price: 25 },
      { minPeople: 5, price: 23 },
      { minPeople: 6, price: 21 },
    ],
    price: 70,
    depositAmount: 14,
    heroImage:
      "/gallery/tours-agadir-surf-lesson.jpg",
    gallery: [
      "https://images.unsplash.com/photo-1553458287-b25ff2a8a778?w=1200&q=85",
      "/gallery/agadir-beach-sunset-swimmers.jpg",
    ],
    shortDescription:
      "Learn to surf on Agadir's warm Atlantic waves — professional instruction, board and wetsuit included.",
    description:
      "Agadir's bay offers consistent beginner-friendly Atlantic swells and warm water year-round, making it one of the best places in Morocco to learn to surf. Our certified instructors work with complete beginners to intermediate surfers. Board, wetsuit, and all equipment provided.",
    highlights: [
      "Professional certified surf instructors",
      "Board and wetsuit included",
      "Beginner and intermediate levels",
      "Warm Atlantic waves on Agadir Bay",
      "Year-round surfing conditions",
    ],
    includes: [
      "2-hour surf lesson",
      "Surfboard and wetsuit rental",
      "Certified ISA instructor",
      "Warm-up and safety briefing",
    ],
    excludes: ["Transport to beach (5-min walk from centre)", "Tips"],
    itinerary: [
      {
        day: 1,
        walking: "2 h session",
        title: "Surf Session — Agadir Bay",
        description:
          "Meet your instructor at the beach at the agreed time. 30-min land lesson (technique + safety), 90 min in the water. Available morning and afternoon sessions daily.",
      },
    ],
    faq: [
      { q: "Do I need any surfing experience?", a: "No. It is graded easy and built for beginners — the session opens with a warm-up and safety briefing led by a certified ISA instructor before you get in the water." },
      { q: "Is equipment provided?", a: "Yes. Surfboard and wetsuit rental are included, along with the 2-hour lesson and the certified instructor. Tips are not included." },
      { q: "How do I get to the beach?", a: "Transport is not included because the beach is about a 5-minute walk from the centre. You meet at the beach for the lesson." },
      { q: "How long is the lesson?", a: "The session runs 2–3 hours in total, including the warm-up, safety briefing, and time in the water, in a small group of 2–8." },
    ],
    meetingPoint: { lat: 30.4206, lng: -9.5981, name: "Agadir Beach, Agadir Bay" },
    seoTitle: "Surf Lessons in Agadir, Atlantic Coast",
    seoDescription:
      "Learn to surf on Agadir Bay's warm Atlantic waves with a certified ISA instructor. Board, wetsuit, and safety briefing included. From €21 pp for 6+.",
    featured: false,
  },
  {
    id: "13",
    slug: "anti-atlas-trekking-agadir",
    relatedPosts: ["anti-atlas-trekking-guide", "what-to-pack-high-atlas-trek-morocco", "best-multi-day-treks-morocco"],
    title: "Agadir to Anti-Atlas Mountains — 3-Day Trek",
    category: "trekking",
    origin: "agadir",
    difficulty: "moderate",
    duration: "3 days / 2 nights",
    groupSize: "1–8 people",
    tourType: "private",
    reviewCount: 29,
    rating: 4.8,
    // Operator-set ladder, 2026-10-03.
    groupPricing: [
      { minPeople: 1, price: 1050 },
      { minPeople: 2, price: 525 },
      { minPeople: 3, price: 410 },
      { minPeople: 4, price: 350 },
      { minPeople: 5, price: 330 },
      { minPeople: 6, price: 310 },
    ],
    price: 1050,
    depositAmount: 210,
    heroImage:
      "/gallery/tours-anti-atlas-trekking-agadir.jpg",
    gallery: [
      "/gallery/tours-anti-atlas-trekking-agadir.jpg",
      "/gallery/atlantic-coast-trek-camels-argan-track.jpg",
      "/gallery/coastal-desert-camp-dusk-tents.jpg",
      "/gallery/tafraoute-painted-rocks.jpg",
    ],
    shortDescription:
      "Three days in the ancient Anti-Atlas — painted valleys, almond blossom gorges, and Berber villages with no other tourists.",
    description:
      "The Anti-Atlas is Morocco's most underrated mountain range — older than the Atlas, stranger in shape, and completely untouched by tourism. Pink granite peaks, saffron-toned gorges, almond groves in blossom, and Berber villages where life has not changed in centuries. Starting from Agadir, this is real Morocco.",
    highlights: [
      "Ancient pink granite peaks of the Anti-Atlas",
      "Tafraoute — the painted rocks valley",
      "Almond blossom gorges (February–March)",
      "Berber villages with no other tourists",
      "Dramatic valley views at sunset",
    ],
    includes: [
      "Certified mountain guide",
      "2 nights in Berber village guesthouses",
      "All meals",
      "Round-trip transport from Agadir",
      "Mule for equipment",
    ],
    excludes: ["Travel insurance (recommended)", "Personal hiking gear", "Tips"],
    itinerary: [
      {
        day: 1,
        meals: "L,D",
        stay: "Guesthouse",
        walking: "3–4 h",
        driving: "≈3 h",
        stop: { name: "Tafraoute", lat: 29.717, lng: -8.967 },
        title: "Agadir → Tafraoute → First Camp",
        description:
          "Drive to Tafraoute (2h30). Visit the painted rocks. Begin trekking into the almond gorges. Night in a Berber guesthouse.",
      },
      {
        day: 2,
        meals: "B,L,D",
        stay: "Guesthouse",
        walking: "6 h",
        ascent: "+700 m",
        stop: { name: "Tafraoute", lat: 29.717, lng: -8.967 },
        title: "High Ridge Traverse",
        description:
          "Full day trekking through pink granite ridges with views of the Ameln Valley below. Night in a Berber guesthouse in a remote village.",
      },
      {
        day: 3,
        meals: "B,L",
        walking: "4–5 h",
        driving: "≈3 h",
        stop: { name: "Agadir", lat: 30.428, lng: -9.598 },
        title: "Valley Descent → Agadir",
        description:
          "Morning descent through argan forest. Traditional lunch in a village. Drive back to Agadir. Arrive by late afternoon.",
      },
    ],
    faq: [
      { q: "How hard is this trek?", a: "It is graded moderate — three days on foot in the Anti-Atlas with two nights in Berber guesthouses. It is more demanding than a day walk but does not require prior high-altitude experience." },
      { q: "Do I have to carry my own bags?", a: "No. A mule carries the equipment between stops, so you walk with a daypack. Personal hiking gear is not provided." },
      { q: "What is included?", a: "A certified mountain guide, two nights of Berber guesthouse accommodation, all meals, round-trip transport from Agadir, and a mule for equipment. Travel insurance (recommended), personal hiking gear, and tips are not included." },
      { q: "Where do we sleep?", a: "In Berber guesthouses in mountain villages — simple, hosted accommodation rather than hotels, with all meals included." },
    ],
    meetingPoint: { lat: 29.7231, lng: -8.9762, name: "Tafraoute, Anti-Atlas Mountains" },
    seoTitle: "3-Day Anti-Atlas Mountains Trek from Agadir",
    seoDescription:
      "3-day trek through Morocco's most underrated mountain range — pink granite peaks, almond blossom gorges, and remote Berber villages. From €310 pp for 6+.",
    featured: true,
  },
  {
    id: "14",
    slug: "sahara-2day-agadir",
    relatedPosts: ["sahara-tour-from-agadir-cost", "sahara-desert-from-agadir", "agafay-vs-merzouga-vs-zagora", "what-to-pack-desert-tour-morocco", "morocco-desert-camp-what-its-really-like", "morocco-desert-in-winter-guide"],
    brief: [
      "Almost every Sahara trip in Morocco leaves from Marrakech. This one leaves from Agadir and takes the southern route through Tata and Foum Zguid to Erg Chegaga, which is a genuinely different desert from the one on the postcards. Chegaga is the largest and most remote dune field in the country, reached by 4x4 across open ground rather than by coach to a roadside camp.",
      "Be clear about the driving, because it is the defining feature: roughly 8 hours and 450 km each way, on both days. That is a lot of vehicle time for a two-day trip, and it is the price of reaching Chegaga from the coast at all. What you get for it is a dune field where you are not sharing the sunset with fifty other people. If long drives are the problem rather than the distance, the 4-day version from Marrakech is the better fit.",
      "Day one runs Agadir–Tata–Foum Zguid and into the dunes, arriving for a sunset camel trek and dinner at camp. Day two is sunrise over the erg, then back through the Draa Valley palmery and its kasbahs. One night under canvas, and the camp is far enough from any town that the Milky Way is visible without trying.",
      "Per person: €990 solo, €500 for two, €407 for three, €360 for four and €320 at five. That covers 4x4 transport throughout, an experienced desert guide, the camp night in a private sleeping tent with dinner and breakfast, and all camel rides. An en-suite tent is available if you would rather not use shared facilities — worth asking about when you book rather than on arrival.",
      "Lunch on day one is not included, and neither are personal items or tips. Group size is 2–10 and the trip is private. It is graded easy: there is no walking to speak of, and the only real demand it makes is tolerance for a long day in a vehicle on a road most visitors to Morocco never see.",
    ],
    title: "Agadir to the Sahara — 2-Day Desert Tour",
    category: "desert",
    origin: "agadir",
    difficulty: "easy",
    duration: "2 days / 1 night",
    groupSize: "1–10 people",
    tourType: "private",
    reviewCount: 47,
    rating: 4.9,
    // Operator-set, revised 2026-09-13: the group tiers were under cost. EUR
    // prices are now 790/400/340/310/280, stored as written below. Solo and
    // the 2-person rate are unchanged; 3, 4 and 5+
    // rise (290->340, 220->310, 195->280).
    //
    // The 2-person tier stayed at 400 deliberately. Taking it to 370, as first
    // proposed, would have made a couple pay 740 against the solo 790 — a
    // larger party paying LESS in total, which price-ladder.test.ts rejects and
    // which lets a solo traveller book two seats to save 50.
    //
    // Note there is no 6-person tier by design — six people pay the 5+ rate.
    //
    // 2026-11-13 owner: Erg Chegaga is EUR 200 more per group than before
    // (quoted to four friends at EUR 1,440 against Zagora's 1,240). Applied as
    // +200 on the group total at every size: 790/400/340/310/280 ->
    // 990/500/407/360/320 (3 people: 1,020 + 200 = 1,220, rounded to 407 pp).
    // zagora-2day-agadir keeps the old ladder.
    groupPricing: [
      { minPeople: 1, price: 990 },
      { minPeople: 2, price: 500 },
      { minPeople: 3, price: 407 },
      { minPeople: 4, price: 360 },
      { minPeople: 5, price: 320 },
    ],
    price: 990,
    depositAmount: 198,
    heroImage:
      "/gallery/tours-sahara-2day-agadir.jpg",
    gallery: [
      "/gallery/blog-what-to-pack-desert-tour-morocco.jpg",
      "/gallery/category-hero-medina-doorway.jpg",
      "/gallery/blog-how-much-does-a-morocco-desert-tour-cost.jpg",
      "/gallery/camels-couched-camp-dawn.jpg",
    ],
    shortDescription:
      "Cross the Anti-Atlas and Draa Valley to the Sahara — camel trek, desert camp, and a sunrise over Erg Chegaga.",
    description:
      "Most Sahara tours leave from Marrakech — this one takes you through the less-travelled southern route via the Draa Valley and Erg Chegaga, the largest and most remote dune field in Morocco. A two-day escape from Agadir that feels like a week away from the world.",
    highlights: [
      "Erg Chegaga — the remote dune field fewer tourists reach",
      "Draa Valley palmery and ancient kasbahs",
      "Sunset and sunrise camel treks",
      "Berber desert camp under the Milky Way — en-suite tent available",
      "Southern route through Tata and Foum Zguid",
    ],
    includes: [
      "4x4 transport throughout",
      "Experienced desert guide",
      "1 night desert camp, private sleeping tent (dinner + breakfast)",
      "All camel rides",
    ],
    excludes: ["Lunch on day 1", "Personal items and tips"],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Desert camp",
        driving: "≈8 h",
        distance: "≈450 km",
        stop: { name: "Erg Chegaga", lat: 29.841402, lng: -6.29299 },
        title: "Agadir → Tata → Foum Zguid → Erg Chegaga",
        description:
          "Depart Agadir at 6:30 am. Drive south through the Anti-Atlas foothills via Tata. Cross the hammada to Foum Zguid. Camel trek into Erg Chegaga at sunset. Berber camp dinner.",
      },
      {
        day: 2,
        meals: "B",
        driving: "≈8 h",
        distance: "≈450 km",
        stop: { name: "Agadir", lat: 30.428, lng: -9.598 },
        title: "Sunrise → Draa Valley → Agadir",
        description:
          "Dawn camel trek for the sunrise over the dunes. Breakfast at camp. Drive north through the magnificent Draa Valley palm groves. Arrive Agadir by evening.",
      },
    ],
    faq: [
      { q: "Can you really reach the desert from Agadir in two days?", a: "Yes — this two-day trip uses 4x4 transport to reach a desert camp for one night, with all camel rides included. It is the shortest genuine desert overnight from Agadir." },
      { q: "What is the camp like?", a: "A permanent desert camp in the Chegaga dunes for one night, with dinner and breakfast included. The standard rate gives you a private sleeping tent with a shared washing block a short walk away. A tent with its own en-suite bathroom and shower is available for +\u20ac30 per person for the night — the trip has only one desert night, so it applies once. See [what a Sahara desert camp is actually like](/en/blog/morocco-desert-camp-what-its-really-like) for the tents, bathrooms and food." },
      { q: "What is included?", a: "4x4 transport throughout, an experienced desert guide, one night at the desert camp in a private sleeping tent with dinner and breakfast, and all camel rides. Washing facilities at the standard rate are a shared block; an en-suite tent is +\u20ac30 per person. Lunch on day one, personal items, and tips are not included." },
      { q: "How demanding is it?", a: "Easy. The distance is covered by 4x4, and the camel rides are short and optional." },
    ],
    meetingPoint: { lat: 30.4278, lng: -9.5981, name: "Agadir — your hotel or riad" },
    seoTitle: "Private 2-Day Sahara Tour, Agadir",
    seoDescription:
      "The remote Erg Chegaga dunes via the southern Draa Valley route — camel trek, Berber desert camp, and a sunrise over the Sahara. From €320 pp for 5+.",
    featured: true,
  },
  {
    id: "15",
    slug: "souss-valley-cultural-tour",
    relatedPosts: ["argan-oil-souss-valley-agadir-guide", "who-are-the-berbers"],
    title: "Agadir to Souss Valley — Argan & Berber Culture Tour",
    category: "cultural",
    origin: "agadir",
    difficulty: "easy",
    isDayTour: true,
    duration: "1 day",
    groupSize: "1–14 people",
    tourType: "private",
    reviewCount: 73,
    rating: 4.7,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // day tour. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 62 },
      { minPeople: 2, price: 35 },
      { minPeople: 3, price: 31 },
      { minPeople: 4, price: 29 },
      { minPeople: 5, price: 28 },
      { minPeople: 6, price: 26 },
    ],
    price: 62,
    depositAmount: 12,
    heroImage:
      "/gallery/tours-souss-valley-cultural-tour.jpg",
    gallery: [
      "/gallery/tours-souss-valley-cultural-tour.jpg",
    ],
    shortDescription:
      "Visit a women-run argan cooperative, a honey village, and a Berber family lunch in the Souss Valley.",
    description:
      "The Souss Valley south of Agadir is the heartland of Moroccan argan production — a UNESCO-protected biosphere where Berber women run the cooperatives that produce the world's most prized oil. Visit the cooperative, watch the traditional extraction process, taste pure argan products, and share a home-cooked lunch with a Berber family.",
    highlights: [
      "Women-run argan oil cooperative visit and tasting",
      "Honey village — local beekeeper demonstration",
      "Traditional Berber family lunch",
      "Souss Valley panoramic viewpoint",
      "Aït Baha market (if market day)",
    ],
    includes: [
      "Round-trip transport from Agadir",
      "Bilingual guide (English/French)",
      "Argan cooperative entrance and tasting",
      "Traditional Berber lunch",
      "Honey tasting",
    ],
    excludes: ["Argan product purchases", "Tips"],
    itinerary: [
      {
        day: 1,
        meals: "L",
        driving: "≈1.5 h round trip",
        distance: "≈90 km round trip",
        title: "Full Day — Souss Valley",
        description:
          "Depart Agadir at 9:00 am. Visit argan cooperative (10:00 am). Drive to honey village. Berber family lunch (1:00 pm). Afternoon visit to Aït Baha or valley viewpoint. Return to Agadir by 5:00 pm.",
      },
    ],
    faq: [
      { q: "What does this day focus on?", a: "The argan story and rural Souss culture — you visit an argan cooperative for a tasting, sample local honey, and share a traditional Berber lunch. It is an easy cultural day from Agadir." },
      { q: "Is the argan cooperative visit a sales stop?", a: "You visit a working cooperative with entrance and tasting included; buying argan products is optional and not part of the price." },
      { q: "What is included?", a: "Round-trip transport from Agadir, a bilingual (English/French) guide, the argan cooperative entrance and tasting, a traditional Berber lunch, and a honey tasting. Argan purchases and tips are not included." },
      { q: "How large is the group?", a: "Between 2 and 14 people, and the trip is private — the group is your own party, so you travel only with the people you booked with. The price per person falls as the group grows." },
    ],
    meetingPoint: { lat: 30.0667, lng: -8.6500, name: "Souss Valley, Aït Baha Region" },
    seoTitle: "Souss Valley Argan Day Trip, Agadir",
    seoDescription: "A women-run argan oil cooperative, a honey village beekeeper and a Berber family lunch in the Souss Valley, Morocco's argan heartland. From €26 pp for 6+.",
    featured: false,
  },
  {
    id: "16",
    slug: "agadir-to-essaouira-day-trip",
    relatedPosts: ["essaouira-day-trip-from-agadir", "best-day-trips-from-agadir"],
    title: "Agadir to Essaouira — Shared Day Trip",
    category: "day-tours",
    origin: "agadir",
    difficulty: "easy",
    duration: "1 day",
    groupSize: "Up to 14 people",
    tourType: "shared",
    reviewCount: 118,
    rating: 4.8,
    // Shared seat at a flat EUR 39 (owner, 2026-10-07), like the shared
    // Marrakech-Essaouira trip. Was a private ladder from EUR 101 solo.
    groupPricing: [{ minPeople: 1, price: 39 }],
    price: 39,
    depositAmount: 8,
    heroImage:
      "/gallery/tours-agadir-to-essaouira-day-trip.jpg",
    gallery: [
      "/gallery/blog-essaouira-day-trip-from-agadir.jpg",
      "/gallery/atlantic-coast-sea-arch-cliff.jpg",
      "/gallery/blog-taghazout-surf-guide-morocco.jpg",
    ],
    shortDescription:
      "The Atlantic coast's most magical city — blue boats, ancient ramparts, and the freshest seafood in Morocco.",
    description:
      "Essaouira is two hours north of Agadir along the Atlantic coast. Its blue-and-white UNESCO medina tumbles straight into crashing ocean waves. Stroll the 18th-century Portuguese ramparts, buy silver Berber jewellery from artisans, eat grilled sardines on the harbour wall, and feel the famous Essaouira trade wind.",
    highlights: [
      "18th-century Portuguese seafront ramparts",
      "UNESCO-listed medina and blue fishing harbour",
      "Fresh seafood lunch on the harbour wall",
      "Artisan workshops: woodwork, jewellery, textiles",
      "Famous Essaouira Atlantic wind",
    ],
    includes: [
      "Round-trip transport from Agadir in a shared air-conditioned minibus",
      "Stop at an argan cooperative",
      "Free time in the medina, on the ramparts and at the harbour",
    ],
    excludes: ["Lunch and personal purchases", "Guide inside the medina", "Tips"],
    itinerary: [
      {
        day: 1,
        driving: "≈2 h each way",
        distance: "≈175 km each way",
        title: "Agadir → Essaouira → Agadir",
        description:
          "Depart Agadir at 8:00 am and drive up the coast road, stopping at an argan cooperative. Arrive in Essaouira late morning with free time for the medina, the ramparts, the harbour and lunch. Depart at 4:30 pm, back in Agadir by 6:30 pm.",
      },
    ],
    faq: [
      { q: "How much time do we get in Essaouira?", a: "Most of the day: you arrive late morning and leave at 4:30 pm, with free time for the medina, the ramparts, the harbour and a long lunch." },
      { q: "What is included?", a: "Round-trip transport from Agadir in a shared air-conditioned minibus and a stop at an argan cooperative. Lunch, a guide inside the medina, personal purchases and tips are not included." },
      { q: "Is it a lot of driving?", a: "About two hours each way on the coast road, broken by the argan stop. The rest of the day is yours in Essaouira." },
      { q: "Is it a shared trip?", a: "Yes. You travel in a shared minibus with other travellers, at €39 per person whatever the size of your party. If you would rather have a vehicle to yourselves, ask us for a private quote." },
    ],
    meetingPoint: { lat: 31.5085, lng: -9.7595, name: "Essaouira Medina, Atlantic Coast" },
    seoTitle: "Shared Essaouira Day Trip from Agadir — €39",
    seoDescription: "Shared day trip from Agadir to Essaouira: UNESCO medina, 18th-century ramparts, the blue fishing harbour and an argan cooperative on the way. €39 per person.",
    featured: false,
  },
  {
    id: "17",
    slug: "marrakech-to-chefchaouen-4day",
    relatedPosts: ["morocco-imperial-cities-route-guide", "marrakech-to-chefchaouen-tour-cost", "chefchaouen-complete-travel-guide", "fes-medina-travel-guide", "marrakech-to-fes-road-trip-guide", "how-booking-a-morocco-tour-works"],
    title: "Marrakech to Chefchaouen — 4-Day Blue City Tour",
    category: "cultural",
    origin: "marrakech",
    difficulty: "easy",
    duration: "4 days / 3 nights",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 43,
    rating: 4.9,
    // The owner's EUR ladder, set 2026-10-09: 890 / 570 / 450 / 410 / 390 / 350
    // per person, flat from six up. Totals rise with every extra traveller.
    groupPricing: [
      { minPeople: 1, price: 890 },
      { minPeople: 2, price: 570 },
      { minPeople: 3, price: 450 },
      { minPeople: 4, price: 410 },
      { minPeople: 5, price: 390 },
      { minPeople: 6, price: 350 },
    ],
    price: 890,
    depositAmount: 178,
    heroImage:
      "/gallery/blog-hero-desert-camp-night.jpg",
    gallery: [
      "/gallery/blog-chefchaouen-complete-travel-guide.jpg",
      "https://images.unsplash.com/photo-1538600838042-6a0c694ffab5?w=1200&q=85",
      "https://images.unsplash.com/photo-1707400015348-b0a5851ab163?w=1200&q=85",
      "/gallery/volubilis-basilica-stork-nest.jpg",
      "/gallery/tours-marrakech-to-fes-3day.jpg",
      "/gallery/volubilis-arch-of-caracalla-through-arch.jpg",
      "/gallery/fes-medina-dusk-kairaouine-roofs.jpg",
    ],
    shortDescription:
      "Four days through Morocco's most iconic imperial cities — ending in the magical blue-washed streets of Chefchaouen in the Rif Mountains.",
    description:
      "This tour links three of Morocco's most photogenic destinations in four days. Drive north from Marrakech through the Middle Atlas cedar forests, spend a day exploring Fes el-Bali — the world's largest medieval city — then continue to Chefchaouen, the legendary Blue City tumbling down the flanks of the Rif Mountains. Cobalt walls, mountain streams, and zero mass tourism.",
    highlights: [
      "Chefchaouen — the Blue City of the Rif Mountains",
      "Fes el-Bali UNESCO medina and Chouara Tanneries",
      "Cedar Forest of Azrou and wild Barbary macaques",
      "Volubilis Roman ruins (UNESCO World Heritage)",
      "Meknes — the Moroccan Versailles",
    ],
    includes: [
      "Private 4x4 transport throughout",
      "English/French-speaking guide",
      "3 nights in a riad or hotel, depending on availability",
      "Breakfast and dinner daily",
      "All transfers and tolls",
    ],
    excludes: ["Lunches", "Tips", "Return transport from Chefchaouen"],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Riad or hotel",
        driving: "≈7 h",
        distance: "≈480 km",
        stop: { name: "Fes", lat: 34.034653, lng: -5.016193 },
        title: "Marrakech → Ifrane → Fes",
        description:
          "Depart Marrakech at 7:00 am. Cross the Middle Atlas. Stop in Ifrane and the Azrou cedar forest for Barbary macaques. Arrive Fes by evening. Check in to your riad or hotel.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Riad or hotel",
        stop: { name: "Fes", lat: 34.034653, lng: -5.016193 },
        title: "Fes Medina Full Day",
        description:
          "Full guided day in Fes el-Bali: Chouara Tanneries, Al-Qarawiyyin University, Medersa Bou Inania, and the ancient souks. Evening walk on the medina walls.",
      },
      {
        day: 3,
        meals: "B,D",
        stay: "Riad or hotel",
        driving: "≈4 h",
        distance: "≈200 km",
        stop: { name: "Chefchaouen", lat: 35.169, lng: -5.263 },
        title: "Fes → Volubilis → Meknes → Chefchaouen",
        description:
          "Morning visit to Volubilis — Morocco's best-preserved Roman ruins. Drive to Meknes (the Moroccan Versailles). Continue to Chefchaouen in the Rif Mountains. Arrive by evening.",
      },
      {
        day: 4,
        meals: "B",
        stop: { name: "Chefchaouen", lat: 35.169, lng: -5.263 },
        title: "Chefchaouen Full Day",
        description:
          "Full day in the Blue City. Guided walk through the medina's blue-washed lanes, the Spanish Mosque viewpoint, and the Ras El-Maa waterfall. Tour concludes in Chefchaouen.",
      },
    ],
    faq: [
      { q: "Does this tour finish in Chefchaouen?", a: "Yes. It is a one-way journey from Marrakech to Chefchaouen over four days, so return transport from Chefchaouen is not included — plan your onward travel." },
      { q: "What is included?", a: "Private 4x4 transport throughout, an English/French-speaking guide, three nights in a riad or hotel (which one depends on availability), breakfast and dinner every day, and all transfers and tolls. Lunches and tips are not included." },
      { q: "How demanding is the trip?", a: "Easy. It is a road journey by private 4x4 with sightseeing stops, not a trek." },
      { q: "Where do we stay?", a: "Three nights in a riad or hotel, depending on availability, with dinner every evening and breakfast every morning." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    brief: [
      "This 4-day one-way tour links Marrakech, Fes, Volubilis, Meknes and the blue-washed mountain town of Chefchaouen without wasting a day backtracking south. Day one is the main transit leg: roughly 480 km and 7 hours north through the Middle Atlas cedar towns and Ifrane into Fes, followed by a full unhurried day exploring Fes el-Bali's tanneries, madrasas and artisan souks on day two.",
      "Day three covers roughly 200 km and 4 hours of driving, combining the UNESCO Roman mosaics of Volubilis and the imperial gates of Meknes before climbing into the Rif Mountains to reach Chefchaouen by evening. Day four belongs to Chefchaouen itself — blue alleys, the Kasbah, Ras El Maa spring and hillside viewpoints — where the tour concludes so you can continue onward to Tangier, Tetouan or Spain.",
      "Three nights in a riad or hotel (depending on availability) are included with breakfast and dinner daily, along with private 4x4 transport, an English- or French-speaking guide, and all transfers and tolls. Because this is a one-way itinerary ending in Chefchaouen, return transport back to Marrakech is not included, nor are lunches or optional tips.",
      "Choose this route if you are flying into Marrakech and out of Tangier (or taking the ferry north) and want Morocco's imperial cities plus Chefchaouen in four private days for 1 to 12 people. If your return flight leaves from Marrakech, our 5-day All 4 Imperial Cities loop brings you straight back to the city.",
    ],
    seoTitle: "Private 4-Day Chefchaouen Blue City Tour",
    seoDescription: "4 days from Marrakech to blue-washed Chefchaouen via Fes, the Roman ruins of Volubilis and Meknes. Private 4x4, riad or hotel nights. From €350 pp for 6+.",
    featured: false,
  },
  {
    id: "18",
    slug: "marrakech-imperial-cities-5day",
    relatedPosts: ["morocco-imperial-cities-route-guide", "5-days-in-morocco-itinerary", "fes-medina-travel-guide", "how-many-days-do-you-need-in-morocco", "morocco-unesco-sites-film-locations", "how-booking-a-morocco-tour-works"],
    title: "Marrakech — All 4 Imperial Cities — 5-Day Grand Tour",
    category: "cultural",
    origin: "marrakech",
    difficulty: "easy",
    duration: "5 days / 4 nights",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 27,
    rating: 4.8,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // vehicle-based. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    //
    // RAISED 30% ON 2026-09-20 at the owner's instruction, every tier plus the
    // deposit. The shape of the curve is unchanged — each figure is the
    // pre-uplift one x1.30, rounded — so it no longer sits on the
    // derived curve above. Do NOT "correct" it back: the uplift is deliberate.
    //
    // Computed from the ORIGINAL figures (913/510/418/367/332/301), not
    // compounded on an earlier 28% pass from the same day. Any future raise is
    // likewise a multiple of the price actually in force, never of the last
    // increase.
    //
    // EUR at the rate in currency-core: 1029 / 575 / 471 / 414 / 375 / 339,
    // up from 792 / 442 / 362 / 318 / 288 / 261. Totals still rise strictly
    // with group size (no tier where a smaller party pays more overall), which
    // is the invariant price-ladder.test.ts guards.
    groupPricing: [
      { minPeople: 1, price: 1029 },
      { minPeople: 2, price: 575 },
      { minPeople: 3, price: 471 },
      { minPeople: 4, price: 414 },
      { minPeople: 5, price: 375 },
      { minPeople: 6, price: 339 },
    ],
    price: 1029,
    depositAmount: 206,
    heroImage:
      "/gallery/tours-marrakech-imperial-cities-5day.jpg",
    gallery: [
      "/gallery/tours-marrakech-to-fes-3day.jpg",
      "/gallery/volubilis-basilica-stork-nest.jpg",
      "/gallery/rabat-hassan-tower-columns.jpg",
      "/gallery/volubilis-arch-of-caracalla-through-arch.jpg",
      "/gallery/volubilis-columns-over-zerhoun-plain.jpg",
      "/gallery/tours-agadir-imperial-cities-6day.jpg",
      "/gallery/fes-medina-dusk-kairaouine-roofs.jpg",
      "/gallery/fes-carpet-shop-stacked-kilims.jpg",
      "/gallery/rabat-mausoleum-mohammed-v-columns.jpg",
      "/gallery/rabat-zellij-tile-fountain.jpg",
      "/gallery/blog-marrakech-medina-complete-guide.jpg",
    ],
    shortDescription:
      "Morocco's four imperial capitals in five days — Marrakech, Meknes, Fes, and Rabat — from a country that has had four seats of power for a thousand years.",
    description:
      "Morocco's four imperial cities — Marrakech, Meknes, Fes, and Rabat — each carry a different chapter of the country's history. This five-day grand circuit takes you through all of them: the labyrinthine medina of Fes, the monumental gates of Meknes, the UNESCO coastal capital of Rabat, and back to the rose city of Marrakech. One of the great overland journeys in Africa.",
    highlights: [
      "All 4 Imperial Cities: Marrakech, Meknes, Fes, Rabat",
      "Volubilis Roman ruins (UNESCO World Heritage)",
      "Hassan Tower in Rabat",
      "Chouara Tanneries in Fes",
      "Bab Mansour — the greatest gate in North Africa",
    ],
    includes: [
      "Private 4x4 transport throughout",
      "English/French/Spanish-speaking guide",
      "4 nights in a riad or hotel, depending on availability",
      "Breakfast and dinner daily",
      "All transfers, tolls, and entrance fees",
    ],
    excludes: ["Lunches", "Tips"],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Riad or hotel",
        driving: "≈7 h",
        distance: "≈410 km",
        stop: { name: "Midelt", lat: 32.6842, lng: -4.7322 },
        title: "Marrakech → Beni Mellal → Midelt",
        description:
          "Drive north-east from Marrakech along the foot of the Atlas, past Beni Mellal, then up through the Middle Atlas to Midelt for the night, on the high plains between the two Atlas ranges.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Riad or hotel",
        driving: "≈5 h",
        distance: "≈300 km",
        stop: { name: "Meknes", lat: 33.893, lng: -5.547 },
        title: "Midelt → Volubilis → Meknes",
        description:
          "Morning at the Volubilis Roman ruins. Afternoon in Meknes: Bab Mansour gate, the royal granaries, and the medina souks. Night in Meknes.",
      },
      {
        day: 3,
        meals: "B,D",
        stay: "Riad or hotel",
        stop: { name: "Fes", lat: 34.034653, lng: -5.016193 },
        title: "Meknes → Fes Full Day",
        description:
          "Full day in Fes el-Bali with an expert guide. Chouara Tanneries, Al-Qarawiyyin, Medersa Bou Inania, and the ancient jewellers' souk. Night in Fes.",
      },
      {
        day: 4,
        meals: "B,D",
        stay: "Riad or hotel",
        driving: "≈3 h",
        distance: "≈200 km",
        stop: { name: "Rabat", lat: 34.021, lng: -6.842 },
        title: "Fes → Rabat",
        description:
          "Drive west to Rabat on the Atlantic coast. Visit the Hassan Tower and Mohammed V Mausoleum, the Kasbah of the Udayas, and the walled medina. Night in Rabat.",
      },
      {
        day: 5,
        meals: "B",
        driving: "≈4 h",
        distance: "≈325 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Rabat → Casablanca → Marrakech",
        description:
          "Optional stop at the Hassan II Mosque in Casablanca (exterior — one of the largest mosques in the world, with a 210 m minaret). Continue south to Marrakech. Arrive by evening.",
      },
    ],
    faq: [
      { q: "Which cities does this cover?", a: "Morocco's imperial cities over five days from Marrakech, by private 4x4, with all transfers, tolls, and entrance fees included so you are not paying at each monument." },
      { q: "What is included?", a: "Private 4x4 transport, an English/French/Spanish-speaking guide, four nights in a riad or hotel (which one depends on availability), breakfast and dinner every day, and all transfers, tolls, and entrance fees. Lunches and tips are not included." },
      { q: "How much walking is there?", a: "It is graded easy, but expect plenty of walking through medinas and monuments each day, so comfortable shoes matter." },
      { q: "Is it private?", a: "Yes, it runs as a private tour for your party of 2–12 with your own guide and vehicle." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    brief: [
      "Morocco's four historic capitals — Marrakech, Meknes, Fes and Rabat — sit across completely different regions, and connecting them in a private 5-day loop avoids train transfers and luggage hassles. Day one leaves Marrakech north via Beni Mellal to Midelt (about 410 km and 7 hours). Day two crosses the Middle Atlas through the Roman ruins of Volubilis to Meknes (about 300 km and 5 hours), setting up a full guided day inside Fes el-Bali on day three.",
      "Fes el-Bali is one of the world's largest car-free urban areas, and exploring it with a local guide turns a confusing maze of alleys into a coherent story of madrasas, artisan quarters and the Chouara tanneries. On day four you drive roughly 200 km (3 hours) west to Rabat for the Kasbah of the Udayas and the Hassan Tower, then return roughly 325 km (4 hours) via Casablanca — pausing at the Hassan II Mosque, one of the largest mosques in the world with its 210 m minaret — back into Marrakech on day five.",
      "Accommodation is four nights in a riad or hotel, depending on availability, with breakfast and dinner included every day — including the Fes night. Private 4x4 transport, your English-, French- or Spanish-speaking guide, all transfers, road tolls and monument entrance fees are covered. Lunches and optional tips are separate.",
      "This circuit is graded easy: the days are built around sightseeing and medina walks rather than strenuous hiking, so it suits couples, families and multi-generational groups of 1 to 12 people. If you want to finish further north in the blue-washed Rif Mountains instead of looping back to Marrakech, compare it with our 4-day Marrakech to Chefchaouen tour.",
    ],
    seoTitle: "5-Day Morocco Imperial Cities Tour",
    seoDescription:
      "Grand circuit through Morocco's four imperial capitals in 5 days. Volubilis Roman ruins, Chouara Tanneries, Bab Mansour, and Hassan Tower. From €339 pp for 6+.",
    featured: false,
  },

  // ─────────────────────────────────────────────
  // DESERT TOURS FROM MARRAKECH (new)
  // ─────────────────────────────────────────────
  {
    id: "23",
    slug: "zagora-2day-marrakech",
    relatedPosts: ["zagora-desert-guide", "how-many-days-sahara-desert-morocco", "merzouga-vs-zagora-which-desert-tour", "what-to-pack-desert-tour-morocco", "morocco-desert-camp-what-its-really-like", "morocco-desert-tour-older-travellers"],
    title: "Marrakech to Zagora — 2-Day Desert Tour",
    category: "desert",
    origin: "marrakech",
    difficulty: "easy",
    duration: "2 days / 1 night",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 143,
    rating: 4.8,
    // Shared departure: a flat per-seat price with no group tiers,
    // because a seat costs the same however many people book it.
    // Benchmarked on their 2-day Zagora shared seat at €69, less 10%.
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // vehicle-based. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 360 },
      { minPeople: 2, price: 195 },
      { minPeople: 3, price: 185 },
      { minPeople: 4, price: 170 },
      { minPeople: 5, price: 145 },
      { minPeople: 6, price: 130 },
      { minPeople: 7, price: 115 },
      { minPeople: 10, price: 105 },
      { minPeople: 14, price: 98 },
    ],
    price: 360,
    depositAmount: 72,
    heroImage:
      "/gallery/children-camels-palm-oasis-draa.jpg",
    gallery: [
      "/gallery/blog-marrakech-to-fes-road-trip-guide.jpg",
      "/gallery/blog-how-much-does-a-morocco-desert-tour-cost.jpg",
      "/gallery/blog-what-to-pack-desert-tour-morocco.jpg",
      "/gallery/caravan-dune-ridge-long-shadows.jpg",
    ],
    shortDescription:
      "The fastest route to the Sahara from Marrakech — through Aït Ben Haddou and the 200 km Draa Valley palmery to a desert camp under the stars near Zagora.",
    description:
      "Two days to the desert and back. Zagora offers a genuine Saharan experience — camel treks, a night in a Berber camp, and a vast star-filled sky — without the longer drive to Merzouga. The route through the Draa Valley is one of the most beautiful in Morocco: 200 km of date palm oasis, ancient kasbahs, and Berber villages lining the river. The dunes at Erg Lehoudi are quieter and less crowded than Erg Chebbi, making this the perfect trip for travellers with limited time who still want the full desert experience.",
    highlights: [
      "Draa Valley — Morocco's longest oasis, 200 km of date palms and kasbahs",
      "Camel trek on the Erg Lehoudi dunes at sunset",
      "Overnight in a Berber desert camp with traditional music",
      "UNESCO Ksar of Aït Ben Haddou",
      "Tamegroute — a 14th-century Koranic library still open to visitors",
      "Less crowded than Merzouga — a more intimate desert experience",
    ],
    includes: [
      "Air-conditioned minibus transport throughout",
      "English-speaking driver-guide",
      "1 night Berber desert camp (dinner + breakfast)",
      "Sunset camel trek",
      "Mineral water and tea",
    ],
    excludes: [
      "Lunches on both days",
      "Personal travel insurance",
      "Tips",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Desert camp",
        driving: "≈7 h",
        distance: "≈360 km",
        stop: { name: "Zagora", lat: 30.332, lng: -5.838 },
        title: "Marrakech → Aït Ben Haddou → Draa Valley → Zagora Camp",
        description:
          "Pick-up from your Marrakech accommodation at 7:00 am. Cross the Tizi n'Tichka pass and stop at the UNESCO Ksar of Aït Ben Haddou. Lunch in Ouarzazate. Drive south through the full length of the Draa Valley oasis — palm groves, mud-brick villages, and ancient granary kasbahs lining the road. Stop at Tamegroute to see the 14th-century library and famous green pottery workshops. Arrive the desert camp near Zagora by late afternoon. Mount a camel for the sunset ride across the dunes. Traditional Berber dinner and music around the campfire.",
      },
      {
        day: 2,
        meals: "B",
        driving: "≈7 h",
        distance: "≈360 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Sunrise over the Dunes → Draa Valley → Marrakech",
        description:
          "Early morning walk or optional camel ride for the desert sunrise. Breakfast at camp. Depart 8:30 am through the Draa Valley oasis in the morning light — a very different atmosphere from the afternoon. Lunch stop in Ouarzazate, Morocco's film capital and home to the Atlas Film Studios, or en route. Cross back over the High Atlas. Arrive Marrakech by 6:30 pm.",
      },
    ],
    faq: [
      { q: "Is Zagora the full Sahara or a closer desert?", a: "Zagora is the nearer desert option from Marrakech, reachable in a two-day trip. It offers a genuine camp night and camel trek without the longer drive to the big Erg Chebbi dunes." },
      { q: "What is the desert night like?", a: "One night in a Berber desert camp with dinner and breakfast, reached by a sunset camel trek. Nights get cold outside summer, so bring a warm layer. More detail in [what a Sahara desert camp is actually like](/en/blog/morocco-desert-camp-what-its-really-like)." },
      { q: "What is included?", a: "Air-conditioned minibus transport, an English-speaking driver-guide, one night at the Berber camp with dinner and breakfast, the sunset camel trek, and mineral water and tea. Lunches on both days, personal travel insurance, and tips are not included." },
      { q: "How demanding is it?", a: "Easy — the distance is covered by minibus and the camel trek is short." },
      { q: "Why choose Zagora over Merzouga?", a: "Distance. Zagora is reachable in a single day's drive from Marrakech, so two days is enough; Merzouga needs three. The trade-off is the dunes — Zagora's are smaller and the landscape is more stony desert than the tall Erg Chebbi sand people picture. If you have three days, Merzouga is the bigger view. If you have two, Zagora is the honest answer." },
      { q: "What are the camp facilities?", a: "Bathroom tents with running water and a shower, beds with blankets, and dinner and breakfast included. There is generator power in the evening. It is a straightforward desert camp rather than a luxury one, which is reflected in the price. Our [desert camp guide](/en/blog/morocco-desert-camp-what-its-really-like) explains what varies between camps and what to ask before booking." },
      { q: "How long is the drive?", a: "About seven hours each way, over the Tizi n'Tichka pass and down through the Draa Valley palm groves. It is a full driving day in each direction, which is the honest shape of a two-day desert trip from Marrakech." },
      { q: "Do we ride camels?", a: "Yes, a short ride into the camp at sunset, and it is optional — walking the same stretch is common. The ride is around an hour, which is comfortable for most people who have never been on a camel." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    featured: false,
    seoTitle: "2-Day Zagora Desert Tour from Marrakech",
    seoDescription:
      "The fastest route to the Sahara — Aït Ben Haddou, the 200 km Draa Valley palmery, and a camel trek into the dunes. From €98 pp for 14+.",
  },
  {
    id: "24",
    slug: "erg-chegaga-3day-marrakech",
    relatedPosts: ["erg-chebbi-vs-erg-chegaga", "how-many-days-sahara-desert-morocco", "morocco-camel-trek-sahara-guide", "luxury-vs-standard-desert-camp-morocco", "erg-chegaga-tour-cost", "morocco-desert-camp-what-its-really-like", "morocco-desert-in-winter-guide"],
    title: "Erg Chegaga from Marrakech — 3-Day Remote Desert Expedition",
    category: "desert",
    origin: "marrakech",
    difficulty: "moderate",
    duration: "3 days / 2 nights",
    groupSize: "1–8 people",
    tourType: "private",
    reviewCount: 64,
    rating: 4.9,
    // In EUR (see lib/currency-core.ts). Benchmarked against
    // marrakech-desert-trips.com's published 3-day Erg Chigaga table
    // (verified Aug 2026) and set 10% under it at every bracket.
    price: 1269,
    depositAmount: 254,
    // Priced per exact group size, mirroring how these trips are quoted.
    // NOT flat brackets: flattening 2–3 and 4–5 to one rate made four
    // people total less than three (€1,172 vs €1,176), so a trio was
    // better off booking a phantom fourth. Per-size tiers never invert.
    // The 1→2 drop is steep because the vehicle and driver-guide cost the
    // same either way; only camp, meals and fees scale per head.
    groupPricing: [
      { minPeople: 1, price: 1269 },
      { minPeople: 2, price: 635 },
      { minPeople: 3, price: 425 },
      { minPeople: 4, price: 336 },
      { minPeople: 5, price: 281 },
    ],
    heroImage:
      "/gallery/tours-erg-chegaga-3day-marrakech.jpg",
    gallery: [
      "/gallery/category-hero-medina-doorway.jpg",
      "/gallery/blog-sahara-desert-facts.jpg",
      "/gallery/blog-marrakech-to-fes-road-trip-guide.jpg",
      "/gallery/blog-how-much-does-a-morocco-desert-tour-cost.jpg",
      "/gallery/group-walking-dune-ridge.jpg",
      "/gallery/dune-summit-arms-raised.jpg",
    ],
    shortDescription:
      "Morocco's most remote desert — Erg Chegaga requires a 4x4 off-road journey past the last paved road to reach Morocco's largest sand sea, with dunes rising up to about 60 m.",
    description:
      "Erg Chegaga is the Sahara that most tourists never find. Unlike Erg Chebbi near Merzouga — where camel trains file past each other in view of hotels — Chegaga requires an off-road 4x4 journey beyond the end of the tarmac at M'Hamid, the last village before the true Sahara. The dune field stretches for kilometres with barely another soul in sight. Three days from Marrakech through Aït Ben Haddou, the palm groves of the Draa Valley, and the edge of the known world — then a night deep in the desert where silence is the only sound.",
    highlights: [
      "Erg Chegaga — Morocco's largest sand sea, fewer tourists, profound silence",
      "4x4 off-road desert crossing from M'Hamid into the dune field",
      "A night in a desert camp, with far fewer camps around than at Merzouga",
      "The Draa Valley — palm groves and kasbahs from Agdz to Zagora",
      "UNESCO Ksar of Aït Ben Haddou",
      "Sunrise and sunset camel treks in a private corner of the Sahara",
    ],
    includes: [
      "Private 4x4 transport throughout",
      "Experienced desert guide with off-road expertise",
      "1 night guesthouse in M'Hamid (dinner and breakfast)",
      "1 night Berber desert camp (all meals)",
      "All camel treks",
      "Mineral water and mint tea",
    ],
    excludes: [
      "Lunches on day 1 and day 3",
      "Personal travel insurance",
      "Tips",
      "Optional quad biking near M'Hamid (available on site)",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Guesthouse",
        driving: "≈8 h",
        distance: "≈460 km",
        stop: { name: "M'Hamid", lat: 29.828, lng: -5.718 },
        title: "Marrakech → Aït Ben Haddou → Zagora → M'Hamid",
        description:
          "Pick-up at 7:00 am. Cross the Tizi n'Tichka pass and visit Aït Ben Haddou. Continue south through Ouarzazate — Morocco's film capital, home to the Atlas Film Studios — and down the Draa Valley, past the palm groves of Agdz and Zagora. Continue to M'Hamid, the last town before the open Sahara. Dinner and overnight in M'Hamid.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Desert camp",
        driving: "2–3 h (4x4)",
        distance: "≈60 km",
        stop: { name: "Erg Chegaga", lat: 29.841402, lng: -6.29299 },
        title: "M'Hamid → Erg Chegaga (4x4 Crossing)",
        description:
          "After breakfast, board the 4x4 — the paved road ends here. Two to three hours of off-road driving through open desert, past scattered nomad camps and fossil-strewn hamada plains. Reach the edge of Erg Chegaga by midday. Camel trek deep into the dune field. Camp is set up in the heart of the erg — no roads, far fewer camps than at Merzouga, no light pollution. Sunset over the dunes. Traditional dinner and a sky blazing with stars.",
      },
      {
        day: 3,
        meals: "B",
        driving: "≈8 h",
        distance: "≈460 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Sahara Sunrise → M'Hamid → Marrakech",
        description:
          "Pre-dawn wake-up to climb the dune crest for sunrise. Breakfast at camp. The 4x4 returns across the desert to M'Hamid. Begin the long, beautiful drive north through Zagora, the Draa Valley, and back over the High Atlas. Arrive Marrakech by 7:30 pm.",
      },
    ],
    faq: [
      { q: "How is Erg Chegaga different from Merzouga?", a: "Chegaga is remoter and quieter. The dune field is wider but lower than Erg Chebbi, and the final approach is by 4x4 across open desert rather than surfaced road. You may see no other camp at all, which is the entire reason to choose it." },
      { q: "Why is this trip rated moderate rather than easy?", a: "The access. Reaching Chegaga means a 4x4 transfer across open desert, which is rougher going than the road route to Merzouga. The walking itself is not demanding — the rating reflects the journey rather than the effort." },
      { q: "Is Erg Chegaga worth the extra effort over Merzouga?", a: "If solitude is what you are actually after, yes. If you want the tall sculpted dunes from the photographs with straightforward access, Merzouga is the better use of the same three days. Neither is a consolation prize; they are different experiences." },
      { q: "How is Erg Chegaga different from Erg Chebbi?", a: "Chegaga is larger, wilder and much harder to reach — the last stretch is off-road across the reg, and there is no town at the edge of it. Erg Chebbi at Merzouga has a road to the dunes and far more camps. If you want the emptier of the two and do not mind the rougher approach, Chegaga is the one." },
      { q: "Do I need a 4x4 for this, and is the off-road section difficult?", a: "Yes, and it is included. The final approach to Chegaga is genuine off-road driving across stony desert, which is why this tour costs more than a Merzouga trip of the same length. Our drivers run it routinely; for passengers it is two to three bumpy hours, not a technical drive." },
      { q: "What are the camp facilities out at Chegaga?", a: "Each tent has its own private bathroom, with proper beds and blankets, and dinner and breakfast are included. Everything is brought in by 4x4 across the reg, and that remoteness is the reason the night sky there is what it is. See [what a Sahara desert camp is actually like](/en/blog/morocco-desert-camp-what-its-really-like) for how camps differ." },
      { q: "How cold does it get at night?", a: "Around 12–18 °C on spring and autumn nights, and near freezing in midwinter. Blankets are provided, and a warm evening layer is worth packing in any season. If you are travelling between December and February, our [winter desert guide](/en/blog/morocco-desert-in-winter-guide) has the real temperatures and a packing list." },
      { q: "Is it Erg Chegaga or Erg Chigaga?", a: "The same place. The name is written several ways in Latin letters, so maps, guidebooks and tour listings use Chegaga, Chigaga and sometimes Chegagua. All of them mean Morocco's largest sand sea, reached by about 60 km of piste from M'Hamid." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    featured: true,
    brief: [
      "Erg Chegaga is the wild alternative to Merzouga: there is no tarmac road to the dunes, no line of roadside hotels, and far fewer camps on the horizon. Day one drives roughly 460 km and 8 hours from Marrakech over the High Atlas via Aït Ben Haddou and the Draa Valley palm oases to the desert edge near Zagora and M'Hamid. Day two leaves the paved road behind for a 60 km off-road 4x4 crossing (2 to 3 hours) across stony hamada and dry riverbeds straight into Morocco's largest sand sea, with dunes up to about 60 m high.",
      "Because the final stretch demands a real 4x4 and an experienced off-road driver, Erg Chegaga stays genuinely quiet even in peak spring and autumn months. The trade-off is distance and effort: both day one and day three are full ~460 km, 8-hour driving days across southern Morocco, so this trip rewards travellers who care more about solitude and wild desert scale than about short highway hops.",
      "Your private 4x4 stays with you throughout the 3 days for your party of 1 to 8 people. The trip includes one night in a guesthouse on day one, one night in a Berber desert camp at Erg Chegaga with private en-suite tent facilities and meals, camel treks in the dunes, mineral water and mint tea. Lunches on days one and three, travel insurance, optional quad biking near M'Hamid and optional tips are separate.",
      "Choose Erg Chegaga over Merzouga if getting off the tarmac and sleeping in a wide, uncrowded sea of sand is the whole reason you are crossing the Atlas. If you want easier tarmac access to the dunes, shorter driving days via the Todra Gorge, or a 4-day option with an Ouarzazate break, look at our Merzouga Erg Chebbi tours instead.",
    ],
    seoTitle: "3-Day Erg Chegaga Tour from Marrakech",
    seoDescription:
      "Morocco's most remote desert experience — 3 days from Marrakech to Erg Chegaga by 4x4, a night in a camp tent with its own bathroom. From €281 pp for 5+.",
  },
  {
    id: "25",
    slug: "desert-4day-marrakech",
    relatedPosts: ["how-much-does-a-morocco-desert-tour-cost", "3-day-vs-4-day-sahara-tour-marrakech", "how-many-days-sahara-desert-morocco", "marrakech-to-merzouga-route-guide", "ait-benhaddou-guide", "stairway-to-heaven-land-art-erfoud", "todra-gorge-guide", "dades-valley-gorges-guide", "morocco-desert-camp-what-its-really-like", "morocco-desert-in-winter-guide", "morocco-desert-tour-older-travellers", "morocco-film-locations-tour"],
    title: "Marrakech Desert Grand Tour — 4 Days",
    category: "desert",
    origin: "marrakech",
    difficulty: "easy",
    duration: "4 days / 3 nights",
    groupSize: "1–10 people",
    tourType: "private",
    reviewCount: 98,
    rating: 4.9,
    // Owner, 2026-10-11: same per-person prices as family-desert-4day-marrakech
    // from two people up (it was cheaper than the 3-day sahara-3day-marrakech
    // at four and five people, because the old tiers came from a fitted curve,
    // not the owner's price list). Solo stays 889. The notes below describe the
    // old ladder and no longer apply.
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // vehicle-based. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    //
    // The 5 and 6+ tiers were raised by hand on 2026-09-06 (273 -> 283,
    // 238 -> 272) because the measured curve discounted large groups further
    // than the operator wanted to go. They no longer sit on that curve, so do
    // not "correct" them back to it. Intended EUR shelf prices: 245 (5) and
    // 236 (6+).
    groupPricing: [
      { minPeople: 1, price: 889 },
      { minPeople: 2, price: 526 },
      { minPeople: 3, price: 399 },
      { minPeople: 4, price: 346 },
      { minPeople: 5, price: 314 },
      { minPeople: 6, price: 270 },
      { minPeople: 7, price: 252 },
      { minPeople: 10, price: 245 },
    ],
    price: 889,
    depositAmount: 178,
    heroImage:
      "/gallery/tours-desert-4day-marrakech.jpg",
    gallery: [
      "/gallery/blog-what-to-pack-desert-tour-morocco.jpg",
      "/gallery/blog-sahara-desert-facts.jpg",
      "/gallery/category-hero-medina-doorway.jpg",
      "/gallery/blog-marrakech-to-fes-road-trip-guide.jpg",
      "/gallery/ait-ben-haddou-kasbah-wide.jpg",
    ],
    shortDescription:
      "Four days through the full sweep of Morocco's south — mountains, canyons, film studios, a night in the desert, and the Road of a Thousand Kasbahs — all the way to Erg Chebbi and back.",
    description:
      "This is the definitive Marrakech desert circuit. Four days to experience everything the south of Morocco offers: the drama of the High Atlas, the cinematic grandeur of Aït Ben Haddou (used in Game of Thrones, Gladiator, and Lawrence of Arabia), the 400 m walls of Todra Gorge, a full night in an Erg Chebbi desert camp, and the return journey via the legendary Road of a Thousand Kasbahs. A tour with enough time to breathe, explore, and genuinely absorb one of the most spectacular landscapes on earth.",
    highlights: [
      "Full night at an Erg Chebbi desert camp — sunset and sunrise camel treks",
      "Todra Gorge — Morocco's most dramatic canyon (walls up to 400 m, 10 m apart at the narrows)",
      "UNESCO Ksar of Aït Ben Haddou — Gladiator and Game of Thrones location",
      "Dades Valley — Valley of a Thousand Kasbahs",
      "Skoura Oasis — sea of date palms and ancient earthen kasbahs",
      "Return via the Road of a Thousand Kasbahs — Draa Valley corridor",
    ],
    includes: [
      "Air-conditioned minibus/4x4 transport throughout",
      "Professional bilingual driver-guide (English/French)",
      "1 night hotel in Dades Valley (dinner + breakfast)",
      "1 night traditional Berber desert camp (dinner + breakfast)",
      "1 night hotel in Ouarzazate (dinner + breakfast)",
      "Sunset and sunrise camel treks at Erg Chebbi",
      "All transfers and access fees",
      "Mineral water and tea throughout",
    ],
    excludes: [
      "Lunches (recommended budget: €12–15 per meal)",
      "Atlas Film Studios entry ticket (optional, ~€7)",
      "Alcoholic beverages",
      "Personal travel insurance",
      "Tips",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Hotel",
        driving: "≈5 h",
        distance: "≈340 km",
        stop: { name: "Aït Ben Haddou", lat: 31.047, lng: -7.129 },
        title: "Marrakech → Aït Ben Haddou → Ouarzazate → Dades Valley",
        description:
          "Pick-up at 7:00 am. Ascend the Tizi n'Tichka pass through the High Atlas (2,260 m). Stop at the UNESCO Ksar of Aït Ben Haddou for a full 45-minute exploration. Lunch break in Ouarzazate with the option to visit the Atlas Film Studios (where Gladiator and Game of Thrones were filmed). Continue through the dramatic Dades Valley — rose-red kasbahs, oasis villages, and the 'monkey fingers' rock formations. Arrive hotel in Dades Valley by 5:00 pm. Dinner and overnight.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Desert camp",
        driving: "≈4 h",
        distance: "≈300 km",
        stop: { name: "Todra Gorge", lat: 31.55, lng: -5.55 },
        title: "Dades Valley → Todra Gorge → Merzouga Desert Camp",
        description:
          "Breakfast at the hotel. Walk into Todra Gorge at its narrowest point — where the canyon closes to about 10 m between sheer limestone walls, with a clear river underfoot. Continue east through the pre-Saharan plains, past oasis towns and nomad pastures. Arrive Merzouga in the afternoon. Board your camel for the sunset trek into Erg Chebbi's towering dunes. Arrive at camp as the sky turns red. Traditional Moroccan tagine for dinner, Berber music around the fire, and a sky alive with stars.",
      },
      {
        day: 3,
        meals: "B,D",
        stay: "Hotel",
        driving: "≈5 h",
        distance: "≈360 km",
        stop: { name: "Erg Chebbi, Merzouga", lat: 31.138236, lng: -3.970775 },
        title: "Sahara Sunrise → Merzouga Village → Ouarzazate",
        description:
          "Rise at 5:30 am to climb the dune and watch the Sahara wake up. Return camel to camp, breakfast, and freshen up at the Merzouga guesthouse. Begin the return via the 'Road of a Thousand Kasbahs' — a different, more southern route on the N12 through Alnif, known for its trilobite fossils, Tazarine and N'Kob, a village of about 45 earthen kasbahs on an old caravan route, before joining the Draa Valley near Agdz. Arrive Ouarzazate in the evening. Overnight in hotel.",
      },
      {
        day: 4,
        meals: "B",
        driving: "≈4 h",
        distance: "≈200 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Ouarzazate → Aït Ben Haddou → Tizi n'Tichka → Marrakech",
        description:
          "Morning visit to Taourirt Kasbah in Ouarzazate (optional). Brief return stop at Aït Ben Haddou for a second angle in the morning light. Climb back over the Tizi n'Tichka pass with panoramic Atlas views. Arrive Marrakech by 5:00 pm.",
      },
    ],
    faq: [
      { q: "How much walking or difficulty is involved?", a: "Very little — it is graded easy. Most distance is by air-conditioned minibus or 4x4; effort is limited to short walks at Todra Gorge and Aït Ben Haddou and the optional camel treks." },
      { q: "Where do we sleep each night?", a: "One night in a Dades Valley hotel, one night in a Berber camp at Erg Chebbi and one night in an Ouarzazate hotel, each with dinner and breakfast. At the camp your tent has proper beds and its own private bathroom with shower and WC; the hotels are private rooms. Our [desert camp guide](/en/blog/morocco-desert-camp-what-its-really-like) covers what the tents and bathrooms are actually like." },
      { q: "What is not included?", a: "Lunches (budget roughly €12–15 per meal), the optional Atlas Film Studios ticket (~€7), alcoholic drinks, personal travel insurance, and tips." },
      { q: "Do we reach the real Sahara?", a: "Yes — you reach Erg Chebbi with a full night at a desert camp plus sunset and sunrise camel treks. The four-day length is what crossing the Atlas properly requires." },
      { q: "What does the fourth day buy me over the 3-day tour?", a: "Time rather than extra distance. The three-day tour drives about 560 km (around 9 hours) from the dunes back to Marrakech in a single day; the four-day tour splits that return with a night in Ouarzazate, so no day is longer than about 5 hours, and you see Aït Ben Haddou again in the morning light on the way home. If the driving is what worries you about a three-day trip, this is the version to book." },
      { q: "How cold does the desert get at night?", a: "In spring and autumn, around 12–18 °C after dark. In midwinter it can approach freezing in the dunes. Blankets are provided at the camp, but a warm layer for the evening is worth packing whatever the season — the drop after sunset is sharp. Our [winter desert guide](/en/blog/morocco-desert-in-winter-guide) has month-by-month temperatures if you are travelling between December and February." },
      { q: "Can dietary requirements be catered for?", a: "Yes. Vegetarian is straightforward everywhere on this route, and vegan, halal and common allergies can be handled if you tell us when booking so the camp and the kasbahs know in advance." },
      { q: "What time do we leave and get back?", a: "We pick you up at your hotel or riad in Marrakech at 7:00 am on day one, and on day four you are back in Marrakech by about 5:00 pm." },
      { q: "Does the desert camp tent have its own bathroom?", a: "Yes. Your tent at the Sahara Garden camp in Erg Chebbi has its own bathroom with a shower and WC, and the camp is air-conditioned. The two hotel nights are private rooms." },
      { q: "How do I book, and what if I need to cancel?", a: "Send an enquiry from this page or message us on WhatsApp; we confirm availability before you pay anything. A deposit of 20% of the tour price secures your dates, and the balance is paid on the first day in cash (euros, dirhams, US dollars or British pounds) or by a bank transfer that has reached us beforehand. We do not take cards. Cancellation is free up to 14 days before departure; after that the fee is 50% of the total, and a no-show is charged in full." },
      { q: "Is this tour suitable for children?", a: "Yes. The driving is split so that no day is longer than about five hours, which is what makes the Sahara workable with children. Families with younger children can also look at our [family 4-day desert tour](/en/tours/family-desert-4day-marrakech), planned around them, at the same price." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    featured: true,
    brief: [
      "The 4-day Marrakech Desert Grand Tour reaches the exact same Erg Chebbi dunes as the 3-day tour and includes one night in the desert camp — the difference is how the driving is paced. Instead of pushing roughly nine hours back from Merzouga to Marrakech in a single day, you break the return with an overnight stay in Ouarzazate so no day on the road exceeds about five hours.",
      "Day one covers around 340 km and 5 hours from Marrakech through Aït Ben Haddou and Ouarzazate to the Dades Valley. Day two is around 300 km and 4 hours via the Todra Gorge to Erg Chebbi in time for the sunset camel ride. On day three you watch sunrise over the dunes, visit Merzouga village and drive about 360 km (5 hours) back to Ouarzazate, leaving a relaxed 200 km (4-hour) final drive over the Tizi n'Tichka pass into Marrakech on day four.",
      "All three nights include dinner and breakfast: one night in a Dades Valley hotel, one night in a permanent Berber desert camp at Erg Chebbi with private bathroom facilities, and one night in a hotel in Ouarzazate. Private air-conditioned transport (4x4 or minibus depending on group size), a bilingual English/French driver-guide, camel treks at sunset and sunrise, and mineral water and tea are included. Lunches, optional Atlas Film Studios entry, alcoholic drinks, travel insurance and tips are separate.",
      "Because the tour is private, the price is per person and set by the size of your group: €889 for one traveller, €526 each for two, €399 for three, €346 for four, €314 for five, €270 for six, €252 each for seven to nine and €245 each for a group of ten. Pick-up and drop-off are at your hotel or riad in Marrakech.",
      "What the night in the dunes feels like depends on the month. Averaged over 2016 to 2025, Erg Chebbi runs from about 18 °C by day and 4 °C at night in January to about 42 °C by day and 28 °C at night in July, when nine days in ten reach 40 °C. March, April, October and November are the most comfortable months, with days of 23 to 29 °C and nights of 10 to 16 °C. In January about one night in eleven drops to freezing, so pack a warm layer for the evening; the camp provides blankets. These are modelled averages from ERA5 weather data, as no weather station stands in the dunes.",
      "This is the version to book if you want to enjoy the south without rushing through Aït Ben Haddou or arriving back in Marrakech exhausted after dark. Because it is private for your group of 1 to 10 people, the per-person price falls sharply as your group grows, and every stop along the way runs on your schedule.",
    ],
    seoTitle: "4-Day Sahara Tour: Marrakech to Merzouga",
    seoDescription: "The complete Marrakech desert circuit: 4 days through Aït Ben Haddou, Todra Gorge, an Erg Chebbi camp and the Road of a Thousand Kasbahs. From €270 pp for 6+.",
  },

  // ─────────────────────────────────────────────
  // DESERT TOURS FROM AGADIR (new)
  // ─────────────────────────────────────────────
  {
    id: "26",
    slug: "merzouga-3day-agadir",
    relatedPosts: ["sahara-tour-from-agadir-cost", "sahara-desert-from-agadir", "merzouga-travel-guide", "stairway-to-heaven-land-art-erfoud", "merzouga-3-day-tour-cost", "morocco-desert-camp-what-its-really-like", "morocco-desert-in-winter-guide"],
    title: "Agadir to Merzouga — 3-Day Sahara Desert Tour",
    category: "desert",
    origin: "agadir",
    difficulty: "easy",
    duration: "3 days / 2 nights",
    groupSize: "1–10 people",
    tourType: "private",
    reviewCount: 52,
    rating: 4.8,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // vehicle-based. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 728 },
      { minPeople: 2, price: 366 },
      { minPeople: 3, price: 267 },
      { minPeople: 4, price: 225 },
      { minPeople: 5, price: 193 },
      { minPeople: 6, price: 170 },
    ],
    price: 728,
    depositAmount: 146,
    heroImage:
      "/gallery/tours-merzouga-3day-agadir.jpg",
    gallery: [
      "/gallery/blog-how-much-does-a-morocco-desert-tour-cost.jpg",
      "/gallery/blog-sahara-desert-facts.jpg",
      "/gallery/category-hero-medina-doorway.jpg",
      "/gallery/blog-what-to-pack-desert-tour-morocco.jpg",
      "/gallery/camels-resting-dune-golden-hour.jpg",
    ],
    shortDescription:
      "From Agadir's Atlantic coast to the Sahara's most iconic dune field — through Taroudant, Taliouine, Aït Ben Haddou — the Game of Thrones and Gladiator kasbah — and Todra Gorge to a sunset camel trek on Erg Chebbi.",
    description:
      "Most Sahara tours leave from Marrakech. This one starts from Agadir — and the southern route adds two places most tourists miss: Taroudant, Morocco's best-preserved medieval rampart city, and Taliouine, the saffron capital of the world. From there the itinerary follows the classic route east through Ouarzazate, Aït Ben Haddou, and Todra Gorge before delivering you to Erg Chebbi — the Sahara's most dramatic dune field — in time for the sunset camel trek. Three days that cover the full width of southern Morocco.",
    highlights: [
      "Erg Chebbi — camel trek at sunset into 160 m dunes",
      "Overnight in a Berber desert camp under the stars",
      "Taroudant — Morocco's finest medieval walled city",
      "Taliouine — the world's saffron capital",
      "UNESCO Ksar of Aït Ben Haddou",
      "Todra Gorge canyon walk (400 m walls)",
    ],
    includes: [
      "Air-conditioned 4x4 transport throughout",
      "English-speaking driver-guide",
      "1 night hotel in Dades Valley or Tinghir (dinner + breakfast)",
      "1 night Berber desert camp at Erg Chebbi (dinner + breakfast)",
      "Sunset and sunrise camel treks",
      "Mineral water and mint tea throughout",
    ],
    excludes: [
      "Lunches on all three days",
      "Personal travel insurance",
      "Tips",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Guesthouse",
        driving: "≈8.5 h",
        distance: "≈480 km",
        stop: { name: "Dades Valley", lat: 31.3739, lng: -5.9956 },
        title: "Agadir → Taroudant → Taliouine → Aït Ben Haddou → Dades Valley",
        description:
          "Early pick-up from your Agadir hotel at 6:30 am. Drive east to Taroudant (1 hour) — walk the 16th-century ramparts and the spice souk of this perfectly preserved medieval city. Continue to Taliouine, Morocco's saffron-growing heartland, for a short stop. Drive through Ouarzazate and visit the UNESCO Ksar of Aït Ben Haddou. Continue through the Dades Valley. Arrive hotel by 6:00 pm. Dinner and overnight.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Desert camp",
        driving: "≈5 h",
        distance: "≈270 km",
        stop: { name: "Erg Chebbi, Merzouga", lat: 31.138236, lng: -3.970775 },
        title: "Dades Valley → Todra Gorge → Erg Chebbi Camp",
        description:
          "Breakfast at hotel. Walk the floor of Todra Gorge — 400 m walls of pink limestone framing a narrow river corridor. Drive east across the desert plains to Merzouga. Board your camel at sunset and ride into the towering dunes of Erg Chebbi. Camp is reached as the sky darkens. Traditional tagine dinner, Berber music, and stargazing in the Saharan dark.",
      },
      {
        day: 3,
        meals: "B",
        driving: "≈12.5 h",
        distance: "≈680 km",
        stop: { name: "Agadir", lat: 30.428, lng: -9.598 },
        title: "Sahara Sunrise → Merzouga → Agadir",
        description:
          "Rise at 5:30 am for the sunrise over the dunes. Return camel ride, breakfast at camp, freshen up in Merzouga. Begin the long return journey west — through Rissani, Tazarine and N'Kob to Agdz, then by Tazenakht, Taliouine and Taroudant to Agadir. This is the longest day of the trip; arrive late in the evening.",
      },
    ],
    faq: [
      { q: "Does this reach the big Erg Chebbi dunes?", a: "Yes — over three days from Agadir you reach the Erg Chebbi dunes at Merzouga, with a camp night and sunset and sunrise camel treks." },
      { q: "Where do we stay?", a: "One night in a hotel in the Dades Valley or Tinghir and one night in a Berber desert camp at Erg Chebbi, both with dinner and breakfast." },
      { q: "What is included?", a: "Air-conditioned 4x4 transport, an English-speaking driver-guide, the two nights described with dinner and breakfast, sunset and sunrise camel treks, and mineral water and mint tea throughout. Lunches on all three days, personal travel insurance, and tips are not included." },
      { q: "How demanding is it?", a: "Easy — the route is covered by 4x4 with stops, and camel rides are short and optional." },
    ],
    meetingPoint: { lat: 30.4278, lng: -9.5981, name: "Agadir — your hotel or riad" },
    featured: false,
    seoTitle: "3-Day Sahara Tour: Agadir to Merzouga",
    seoDescription:
      "From Agadir's Atlantic coast to the Sahara — via Taroudant, Taliouine, Aït Ben Haddou, and a sunset camel trek on Erg Chebbi. From €170 pp for 6+.",
  },
  {
    id: "27",
    slug: "zagora-2day-agadir",
    relatedPosts: ["zagora-desert-guide", "sahara-desert-from-agadir", "zagora-2-day-tour-cost", "morocco-desert-camp-what-its-really-like"],
    title: "Agadir to Zagora — 2-Day Desert Tour",
    category: "desert",
    origin: "agadir",
    difficulty: "easy",
    duration: "2 days / 1 night",
    groupSize: "1–10 people",
    tourType: "private",
    reviewCount: 41,
    rating: 4.7,
    // Operator-set, 2026-09-07, cost-driven rather than curve-derived: the camp
    // charges more than the scaled ladder assumed. EUR targets 804/400/290/220/195
    // were set when prices were stored in USD; the solo rate has shown as
    // EUR 790 since, and is stored as that. Note there is no
    // 6-person tier by design — six people pay the 5+ rate.
    // 2026-11-10 owner: same prices as sahara-2day-agadir (Agadir → Erg
    // Chegaga), so 3/4/5+ rose from 290/220/195 to 340/310/280.
    // 2026-11-13: Chegaga went EUR 200 per group higher; Zagora did not.
    groupPricing: [
      { minPeople: 1, price: 790 },
      { minPeople: 2, price: 400 },
      { minPeople: 3, price: 340 },
      { minPeople: 4, price: 310 },
      { minPeople: 5, price: 280 },
    ],
    price: 790,
    depositAmount: 158,
    heroImage:
      "/gallery/tours-zagora-2day-agadir.jpg",
    gallery: [
      "/gallery/blog-marrakech-to-fes-road-trip-guide.jpg",
      "/gallery/blog-how-much-does-a-morocco-desert-tour-cost.jpg",
      "/gallery/blog-what-to-pack-desert-tour-morocco.jpg",
      "/gallery/camels-resting-acacia-tree.jpg",
    ],
    shortDescription:
      "Two days from Agadir's Atlantic beaches to the desert — via the walled city of Taroudant, the carpet capital of Taznakht, and the 200 km Draa Valley palmery to the Zagora dunes.",
    description:
      "The quickest route from Agadir to the desert does not go through Marrakech. It heads east through Taroudant and Taznakht, entering the Draa Valley from the south — Morocco's longest oasis, a ribbon of date palms, ancient kasbahs, and Berber settlements stretching 200 km through the pre-Saharan south. Zagora's dunes are quieter than Merzouga, the atmosphere is more intimate, and after a night in a traditional Berber camp listening to music under an immense black sky, the drive back feels entirely worth it.",
    highlights: [
      "Zagora dunes — a quieter, more intimate desert camp experience",
      "Draa Valley — 200 km of date palm oasis and ancient kasbahs",
      "Taroudant — best-preserved medieval ramparts in Morocco",
      "Taznakht — Berber carpet weaving capital",
      "Sunset camel trek and stargazing from the desert",
      "Tamegroute's 14th-century Koranic library",
    ],
    includes: [
      "Air-conditioned transport throughout",
      "English-speaking driver-guide",
      "1 night Berber desert camp (dinner + breakfast)",
      "Sunset camel trek",
      "Mineral water and mint tea",
    ],
    excludes: [
      "Lunches on both days",
      "Personal travel insurance",
      "Tips",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Desert camp",
        driving: "≈8 h",
        distance: "≈500 km",
        stop: { name: "Zagora", lat: 30.332, lng: -5.838 },
        title: "Agadir → Taroudant → Taznakht → Draa Valley → Zagora",
        description:
          "Pick-up from your Agadir hotel at 7:30 am. Drive east to Taroudant — walk the 16th-century ochre ramparts and the Berber market. Continue to Taznakht, the Berber carpet-weaving capital. Enter the Draa Valley from the west and follow it south through date palm groves and ancient villages to Zagora. Arrive the desert camp in time for a sunset camel ride on the dunes. Traditional Berber dinner and music under the stars.",
      },
      {
        day: 2,
        meals: "B",
        driving: "≈8 h",
        distance: "≈500 km",
        stop: { name: "Agadir", lat: 30.428, lng: -9.598 },
        title: "Sunrise → Tamegroute → Draa Valley → Agadir",
        description:
          "Optional early morning camel ride for the sunrise. Breakfast at camp. Stop at Tamegroute — a village with a 14th-century Koranic library housing hand-illuminated manuscripts and a famous green-glazed pottery cooperative. Drive north through the full length of the Draa Valley in the morning light. Return through Ouarzazate, Morocco's film capital, and back to Agadir. Arrive by 6:30 pm.",
      },
    ],
    faq: [
      { q: "Is this the full Sahara?", a: "Zagora is the nearer desert from Agadir, done as a two-day trip with a Berber camp night and a sunset camel trek — a genuine desert overnight without the longest drives." },
      { q: "What is included?", a: "Air-conditioned transport, an English-speaking driver-guide, one night at a Berber desert camp with dinner and breakfast, the sunset camel trek, and mineral water and mint tea. Lunches on both days, personal travel insurance, and tips are not included." },
      { q: "What is the camp night like?", a: "A Berber desert camp with dinner and breakfast; bring a warm layer as desert nights get cold outside summer. See [what a Sahara desert camp is actually like](/en/blog/morocco-desert-camp-what-its-really-like)." },
      { q: "How demanding is it?", a: "Easy — transport does the distance and the camel trek is short." },
    ],
    meetingPoint: { lat: 30.4278, lng: -9.5981, name: "Agadir — your hotel or riad" },
    featured: false,
    seoTitle: "Private 2-Day Zagora Tour, Agadir",
    seoDescription:
      "From Agadir's coast to the Zagora desert in 2 days — via Taroudant, the 200 km Draa Valley palmery, and a sunset camel trek. From €280 pp for 5+.",
  },
  {
    id: "28",
    slug: "erg-chegaga-3day-agadir",
    relatedPosts: ["sahara-tour-from-agadir-cost", "erg-chebbi-vs-erg-chegaga", "sahara-desert-from-agadir", "what-to-pack-desert-tour-morocco", "morocco-desert-camp-what-its-really-like", "morocco-desert-in-winter-guide"],
    title: "Agadir to Erg Chegaga — 3-Day Remote Desert Tour",
    category: "desert",
    origin: "agadir",
    difficulty: "moderate",
    duration: "3 days / 2 nights",
    groupSize: "1–8 people",
    tourType: "private",
    reviewCount: 28,
    rating: 4.9,
    // Benchmarked 10% under their 3-day Agadir to Erg Chigaga — same trip
    // (published table, verified Aug 2026).
    price: 1209,
    depositAmount: 242,
    groupPricing: [
      { minPeople: 1, price: 1209 },
      { minPeople: 2, price: 605 },
      { minPeople: 3, price: 427 },
      { minPeople: 4, price: 327 },
      { minPeople: 5, price: 281 },
    ],
    heroImage:
      "/gallery/tours-erg-chegaga-3day-agadir.jpg",
    gallery: [
      "/gallery/blog-sahara-desert-facts.jpg",
      "/gallery/category-hero-medina-doorway.jpg",
      "/gallery/blog-how-much-does-a-morocco-desert-tour-cost.jpg",
      "/gallery/group-walking-dune-ridge.jpg",
    ],
    shortDescription:
      "Agadir's best Sahara route — south through the Anti-Atlas foothills and Draa Valley to reach Erg Chegaga, Morocco's most remote dune field, by 4x4.",
    description:
      "From Agadir, the route to Erg Chegaga is the most natural in Morocco. Head south through the Anti-Atlas foothills via Tata and Foum Zguid, entering the edge of the Sahara from the west — a very different approach than the standard Marrakech route. Erg Chegaga is the Sahara for those who want fewer tourists, larger dunes in total, and a more genuine feeling of wilderness. The 4x4 crossing from M'Hamid is part of the adventure. A night deep in the desert, away from everything.",
    highlights: [
      "Erg Chegaga — Morocco's most remote dune field, reached by 4x4",
      "Unique southern approach via Anti-Atlas foothills and Tata",
      "A night in a Berber camp, with far fewer camps around than at Merzouga",
      "Draa Valley return — full 200 km oasis corridor",
      "Sunset and sunrise camel treks on vast, empty dunes",
      "Some of the darkest skies in North Africa for stargazing",
    ],
    includes: [
      "Private 4x4 transport throughout",
      "Experienced desert guide with off-road expertise",
      "1 night accommodation in Foum Zguid or M'Hamid",
      "1 night Berber desert camp at Erg Chegaga (all meals)",
      "All camel treks",
      "Mineral water and tea throughout",
    ],
    excludes: [
      "Lunches on days 1 and 3",
      "Personal travel insurance",
      "Tips",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Guesthouse",
        driving: "≈7 h",
        distance: "≈400 km",
        stop: { name: "Foum Zguid", lat: 30.087, lng: -6.868 },
        title: "Agadir → Anti-Atlas Foothills → Tata → Foum Zguid / M'Hamid",
        description:
          "Early pick-up from Agadir at 6:30 am. Drive south through the Anti-Atlas foothills — the oldest mountain range in Morocco, stranger and more ancient-looking than the High Atlas. Pass through the oasis town of Tata and continue to Foum Zguid or M'Hamid, the last settlements before Erg Chegaga. Dinner and overnight.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Desert camp",
        driving: "2–3 h (4x4)",
        distance: "≈70 km",
        stop: { name: "Erg Chegaga", lat: 29.841402, lng: -6.29299 },
        title: "4x4 Crossing into Erg Chegaga",
        description:
          "After breakfast, the paved road ends. Board the 4x4 for the off-road crossing — two to three hours of desert driving through open hammada, fossil plains, and scattered acacia. Arrive at the edge of Erg Chegaga by midday. Camel trek into the dune field. Camp is set deep in the erg. Sunset over the dunes, dinner by firelight, a silence you will not forget.",
      },
      {
        day: 3,
        meals: "B",
        driving: "≈8 h",
        distance: "≈450 km",
        stop: { name: "Agadir", lat: 30.428, lng: -9.598 },
        title: "Sunrise → M'Hamid → Draa Valley → Agadir",
        description:
          "Rise before dawn for the full sunrise over the dunes. Breakfast at camp. The 4x4 returns across the desert to M'Hamid. Drive north through the Draa Valley — one of the most beautiful drives in Morocco — and back to Agadir via Zagora and Ouarzazate, Morocco's film capital. Arrive Agadir by 8:00 pm.",
      },
    ],
    faq: [
      { q: "How is Erg Chegaga different from other desert trips?", a: "Erg Chegaga is the wilder, less-visited big dune field, reached by off-road 4x4. This trip is graded moderate and reaches a camp deep in the erg — more remote than the Zagora or Merzouga routes." },
      { q: "Where do we stay?", a: "One night in Foum Zguid or M'Hamid and one night at the Berber desert camp at Erg Chegaga, with all meals included at the camp." },
      { q: "What is included?", a: "Private 4x4 transport with an off-road-experienced desert guide, the two nights described (one at camp with all meals), all camel treks, and mineral water and tea throughout. Lunches on days 1 and 3, personal travel insurance, and tips are not included." },
      { q: "Why is it graded moderate?", a: "The remoteness and long off-road driving to reach Erg Chegaga make it more involved than the easy desert circuits, though it is not a trek." },
      { q: "How do I book, and what if I need to cancel?", a: "Send an enquiry from this page or message us on WhatsApp; we confirm availability before you pay anything. A deposit of 20% of the tour price secures your dates, and the balance is paid on the first day in cash (euros, dirhams, US dollars or British pounds) or by a bank transfer that has reached us beforehand. We do not take cards. Cancellation is free up to 14 days before departure; after that the fee is 50% of the total, and a no-show is charged in full." },
    ],
    meetingPoint: { lat: 30.4278, lng: -9.5981, name: "Agadir — your hotel or riad" },
    featured: false,
    seoTitle: "3-Day Erg Chegaga Tour from Agadir",
    seoDescription:
      "Morocco's most remote desert from Agadir — 3 days through the Anti-Atlas to Erg Chegaga via 4x4, a night in a Berber desert camp. From €281 pp for 5+.",
  },
  {
    id: "29",
    slug: "desert-4day-agadir",
    relatedPosts: ["sahara-tour-from-agadir-cost", "sahara-desert-from-agadir", "best-day-trips-from-agadir", "stairway-to-heaven-land-art-erfoud", "what-to-pack-desert-tour-morocco", "morocco-desert-camp-what-its-really-like", "morocco-desert-in-winter-guide", "morocco-desert-tour-older-travellers"],
    title: "Agadir Desert Grand Tour — 4 Days",
    category: "desert",
    origin: "agadir",
    difficulty: "easy",
    duration: "4 days / 3 nights",
    groupSize: "1–10 people",
    tourType: "private",
    reviewCount: 39,
    rating: 4.8,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // vehicle-based. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 1146 },
      { minPeople: 2, price: 628 },
      { minPeople: 3, price: 489 },
      { minPeople: 4, price: 428 },
      { minPeople: 5, price: 385 },
      { minPeople: 6, price: 351 },
    ],
    price: 1146,
    depositAmount: 229,
    heroImage:
      "/gallery/tours-desert-4day-agadir.jpg",
    gallery: [
      "/gallery/blog-what-to-pack-desert-tour-morocco.jpg",
      "/gallery/blog-how-much-does-a-morocco-desert-tour-cost.jpg",
      "/gallery/blog-sahara-desert-facts.jpg",
      "/gallery/blog-marrakech-to-fes-road-trip-guide.jpg",
    ],
    shortDescription:
      "Four days from the Atlantic coast to the Sahara and back — Taroudant, Aït Ben Haddou, Todra Gorge, a full night in an Erg Chebbi desert camp, and the Road of a Thousand Kasbahs.",
    description:
      "The ultimate desert circuit starting from Agadir — and it has one advantage over every Marrakech tour: two destinations that Marrakech tourists miss. Taroudant's perfectly preserved 16th-century ramparts and Taliouine's saffron fields are worth the early start. From there the itinerary follows the great southern arc: Aït Ben Haddou, Ouarzazate, the Dades Valley, Todra Gorge, and Erg Chebbi — the most iconic dune field in Morocco. Four days that show you the full width and depth of the Moroccan south.",
    highlights: [
      "Erg Chebbi desert camp — two camel treks, a full desert night",
      "Taroudant — medieval walled city unique to the Agadir route",
      "Taliouine — the world's saffron capital (unique to Agadir route)",
      "UNESCO Ksar of Aït Ben Haddou",
      "Todra Gorge — walk between 400 m canyon walls",
      "Road of a Thousand Kasbahs — return via ancient caravan route",
    ],
    includes: [
      "Air-conditioned 4x4 transport throughout",
      "Professional bilingual driver-guide (English/French)",
      "1 night hotel in Dades Valley (dinner + breakfast)",
      "1 night Berber desert camp at Erg Chebbi (dinner + breakfast)",
      "1 night hotel in Ouarzazate (dinner + breakfast)",
      "Sunset and sunrise camel treks",
      "Mineral water and mint tea throughout",
    ],
    excludes: [
      "Lunches throughout (budget €12–15 per meal)",
      "Atlas Film Studios entry (optional, ~€7)",
      "Alcoholic beverages",
      "Personal travel insurance",
      "Tips",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Guesthouse",
        driving: "≈8.5 h",
        distance: "≈480 km",
        stop: { name: "Dades Valley", lat: 31.3739, lng: -5.9956 },
        title: "Agadir → Taroudant → Taliouine → Aït Ben Haddou → Dades Valley",
        description:
          "Pick-up from your Agadir hotel at 6:30 am. Drive east to Taroudant — explore the best-preserved 16th-century ramparts in Morocco and the ancient Berber spice market. Continue to Taliouine for a saffron cooperative visit. Drive through Ouarzazate and stop at the UNESCO Ksar of Aït Ben Haddou. Continue through the dramatic Dades Valley. Arrive hotel by 6:00 pm. Dinner and overnight.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Desert camp",
        driving: "≈5 h",
        distance: "≈270 km",
        stop: { name: "Erg Chebbi, Merzouga", lat: 31.138236, lng: -3.970775 },
        title: "Dades Valley → Todra Gorge → Erg Chebbi Camp",
        description:
          "Breakfast at hotel. Walk the floor of Todra Gorge — 400 m limestone walls, a river underfoot, and almost no crowds in the early morning. Drive east through the pre-Saharan oasis landscape to Merzouga. Mount your camel at the dune edge and ride into Erg Chebbi as the sun sets. Reach camp as darkness falls. Traditional tagine, Gnawa music, stargazing in the Saharan sky.",
      },
      {
        day: 3,
        meals: "B,D",
        stay: "Hotel",
        driving: "≈9 h",
        distance: "≈440 km",
        stop: { name: "Ouarzazate", lat: 30.917, lng: -6.917 },
        title: "Sahara Sunrise → Road of a Thousand Kasbahs → Ouarzazate",
        description:
          "Pre-dawn wake-up for the sunrise over the dunes. Return camel to camp. Breakfast and freshen up. Take the Road of a Thousand Kasbahs — a southern return route through Tazarine, N'Kob, and the Draa Valley corridor, lined with ancient earthen kasbahs that once served the trans-Saharan caravans. Arrive Ouarzazate by evening. Overnight in hotel.",
      },
      {
        day: 4,
        meals: "B",
        driving: "≈6.5 h",
        distance: "≈370 km",
        stop: { name: "Agadir", lat: 30.428, lng: -9.598 },
        title: "Ouarzazate → Aït Ben Haddou → Taliouine → Agadir",
        description:
          "Optional morning visit to the Atlas Film Studios or Taourirt Kasbah in Ouarzazate. Brief stop at Aït Ben Haddou in the morning light. Then west through Tazenakht, Taliouine and Taroudant to Agadir. Arrive by 8:00 pm.",
      },
    ],
    faq: [
      { q: "How demanding is this four-day desert trip?", a: "Easy. Distances are covered by air-conditioned 4x4; the effort is short walks at the sights and the optional camel treks at Erg Chebbi." },
      { q: "Where do we sleep?", a: "One night in a Dades Valley hotel, one night in a Berber camp at Erg Chebbi, and one night in an Ouarzazate hotel. Dinner and breakfast are included except the final Ouarzazate morning (breakfast only)." },
      { q: "What is not included?", a: "Lunches throughout (budget €12–15 per meal), the optional Atlas Film Studios entry (~€7), alcoholic drinks, personal travel insurance, and tips." },
      { q: "Does it reach the real dunes?", a: "Yes — Erg Chebbi at Merzouga, with sunset and sunrise camel treks and a full camp night." },
    ],
    meetingPoint: { lat: 30.4278, lng: -9.5981, name: "Agadir — your hotel or riad" },
    featured: false,
    seoTitle: "Private 4-Day Agadir Desert Tour",
    seoDescription:
      "The complete Agadir desert grand tour — 4 days via Taroudant, Aït Ben Haddou, Todra Gorge and an Erg Chebbi camp. From €351 pp for 6+.",
  },

  // ─────────────────────────────────────────────
  // IMPERIAL CITIES FROM AGADIR
  // ─────────────────────────────────────────────
  {
    id: "19",
    slug: "agadir-to-fes-4day",
    relatedPosts: ["fes-medina-travel-guide", "marrakech-to-fes-road-trip-guide"],
    title: "Agadir to Fes — 4-Day Imperial Cities Tour",
    category: "cultural",
    origin: "agadir",
    difficulty: "easy",
    duration: "4 days / 3 nights",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 34,
    rating: 4.7,
    // Benchmarked 10% under their 4-day Agadir to Merzouga — same length, same start point
    // (published table, verified Aug 2026).
    price: 1030,
    depositAmount: 206,
    groupPricing: [
      { minPeople: 1, price: 1030 }, // €1030
      { minPeople: 2, price: 567 }, // €567
      { minPeople: 3, price: 472 }, // €472
      { minPeople: 4, price: 418 }, // €418
      { minPeople: 5, price: 356 }, // €356
      { minPeople: 6, price: 324 }, // €324
      { minPeople: 7, price: 306 }, // €306
      { minPeople: 10, price: 292 }, // €292
      { minPeople: 14, price: 272 }, // €272  (raised from €266 — the source table inverts here)
    ],
    heroImage:
      "/gallery/tours-agadir-to-fes-4day.jpg",
    gallery: [
      "/gallery/tours-marrakech-to-fes-3day.jpg",
      "/gallery/tours-agadir-imperial-cities-6day.jpg",
      "/gallery/blog-marrakech-medina-complete-guide.jpg",
      "/gallery/fes-medina-dusk-kairaouine-roofs.jpg",
      "/gallery/fes-carpet-shop-stacked-kilims.jpg",
      "/gallery/fes-kairaouine-minaret-lit-dusk.jpg",
    ],
    shortDescription:
      "From the Atlantic coast to the medieval heart of Morocco — Marrakech, the High Atlas, the cedar forests, and the ancient medina of Fes.",
    description:
      "Starting from Agadir, this four-day journey climbs from the Atlantic coast through Marrakech and over the High Atlas before reaching Fes el-Bali — the world's largest living medieval city. Cross the Tizi n'Tichka pass, pause at the UNESCO Ksar of Aït Ben Haddou, wander the Middle Atlas cedar forests where wild Barbary macaques roam, and lose yourself in the labyrinthine souks of Fes.",
    highlights: [
      "Tizi n'Tichka mountain pass (2,260 m)",
      "Aït Ben Haddou UNESCO World Heritage Ksar",
      "Ifrane — Morocco's Alpine village",
      "Cedar Forest of Azrou and Barbary macaques",
      "Fes el-Bali medina and Chouara Tanneries",
    ],
    includes: [
      "Private 4x4 transport throughout",
      "English/French-speaking guide",
      "3 nights in a riad or hotel, depending on availability",
      "Breakfast and dinner daily",
      "All transfers and tolls",
    ],
    excludes: ["Lunches", "Tips", "Return transport from Fes"],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Riad or hotel",
        driving: "≈3 h",
        distance: "≈250 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Agadir → Marrakech",
        description:
          "Depart Agadir in the morning. Drive north on the motorway over the western High Atlas to Marrakech (3h). Afternoon at leisure or optional medina walk. Night in a Marrakech riad or hotel.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Riad or hotel",
        driving: "≈11 h",
        distance: "≈640 km",
        stop: { name: "Midelt", lat: 32.6842, lng: -4.7322 },
        title: "Marrakech → Tizi n'Tichka → Aït Ben Haddou → Midelt",
        description:
          "Ascend the Atlas via Tizi n'Tichka. Visit Aït Ben Haddou. Continue through the Ziz Valley to Midelt for the night.",
      },
      {
        day: 3,
        meals: "B,D",
        stay: "Riad or hotel",
        driving: "≈4 h",
        distance: "≈220 km",
        stop: { name: "Fes", lat: 34.034653, lng: -5.016193 },
        title: "Midelt → Ifrane → Azrou Cedar Forest → Fes",
        description:
          "Drive through the Middle Atlas. Stop in Ifrane and the cedar forest at Azrou to spot wild Barbary macaques. Arrive Fes by afternoon. Check in to your riad or hotel.",
      },
      {
        day: 4,
        meals: "B",
        stop: { name: "Fes", lat: 34.034653, lng: -5.016193 },
        title: "Fes Medina Full Day",
        description:
          "Guided exploration of Fes el-Bali: Chouara Tanneries, Al-Qarawiyyin University, Medersa Bou Inania, and the labyrinthine souks. Tour concludes in Fes.",
      },
    ],
    faq: [
      { q: "Does this trip end in Fes?", a: "Yes — it is a one-way journey from Agadir to Fes over four days, so return transport from Fes is not included." },
      { q: "What is included?", a: "Private 4x4 transport throughout, an English/French-speaking guide, three nights in a riad or hotel (which one depends on availability), breakfast and dinner every day, and all transfers and tolls. Lunches and tips are not included." },
      { q: "How demanding is it?", a: "Easy — a road journey by private 4x4 with sightseeing stops rather than any trekking." },
      { q: "Where do we stay?", a: "Three nights in a riad or hotel, depending on availability, with dinner each evening and breakfast each morning." },
    ],
    meetingPoint: { lat: 30.4278, lng: -9.5981, name: "Agadir — your hotel or riad" },
    seoTitle: "Private 4-Day Agadir to Fes Tour",
    seoDescription: "Agadir to Fes via Marrakech, Tizi n'Tichka and the Middle Atlas cedar forests. 4-day private 4x4 tour, riad or hotel nights. From €324 pp for 6+.",
    featured: false,
  },
  {
    id: "20",
    slug: "agadir-to-chefchaouen-5day",
    relatedPosts: ["chefchaouen-complete-travel-guide", "marrakech-to-chefchaouen-tour-cost"],
    title: "Agadir to Chefchaouen — 5-Day Blue City Tour",
    category: "cultural",
    origin: "agadir",
    difficulty: "easy",
    duration: "5 days / 4 nights",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 22,
    rating: 4.9,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // vehicle-based. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 691 },
      { minPeople: 2, price: 386 },
      { minPeople: 3, price: 316 },
      { minPeople: 4, price: 277 },
      { minPeople: 5, price: 251 },
      { minPeople: 6, price: 228 },
    ],
    price: 691,
    depositAmount: 138,
    heroImage:
      "/gallery/tours-agadir-to-chefchaouen-5day.jpg",
    gallery: [
      "/gallery/blog-chefchaouen-complete-travel-guide.jpg",
      "https://images.unsplash.com/photo-1538600838042-6a0c694ffab5?w=1200&q=85",
      "https://images.unsplash.com/photo-1707400015348-b0a5851ab163?w=1200&q=85",
      "/gallery/volubilis-basilica-stork-nest.jpg",
      "/gallery/tours-marrakech-to-fes-3day.jpg",
      "/gallery/volubilis-arch-of-caracalla-through-arch.jpg",
      "/gallery/fes-medina-dusk-kairaouine-roofs.jpg",
    ],
    shortDescription:
      "Five days from the Atlantic coast to the blue-washed streets of Chefchaouen — via Marrakech, Fes, and the Roman ruins of Volubilis.",
    description:
      "This five-day circuit begins in Agadir and threads together Morocco's most photogenic destinations. Drive up to Marrakech, cross the Middle Atlas cedar forests, explore Fes el-Bali — the world's largest medieval city — visit the Roman ruins of Volubilis and the imperial gates of Meknes, then finish in Chefchaouen, the legendary Blue City tumbling down the flanks of the Rif Mountains.",
    highlights: [
      "Chefchaouen — the Blue City of the Rif Mountains",
      "Fes el-Bali UNESCO medina and Chouara Tanneries",
      "Cedar Forest of Azrou and wild Barbary macaques",
      "Volubilis Roman ruins (UNESCO World Heritage)",
      "Meknes — the Moroccan Versailles",
    ],
    includes: [
      "Private 4x4 transport throughout",
      "English/French-speaking guide",
      "4 nights in a riad or hotel, depending on availability",
      "Breakfast and dinner daily",
      "All transfers and tolls",
    ],
    excludes: ["Lunches", "Tips", "Return transport from Chefchaouen"],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Riad or hotel",
        driving: "≈3 h",
        distance: "≈250 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Agadir → Marrakech",
        description:
          "Depart Agadir in the morning. Drive north to Marrakech (3h). Afternoon at leisure. Night in a Marrakech riad or hotel.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Riad or hotel",
        driving: "≈8 h",
        distance: "≈480 km",
        stop: { name: "Fes", lat: 34.034653, lng: -5.016193 },
        title: "Marrakech → Ifrane → Fes",
        description:
          "Depart Marrakech early. Cross the Middle Atlas. Stop in Ifrane and the Azrou cedar forest for Barbary macaques. Arrive Fes by evening. Check in to your riad or hotel.",
      },
      {
        day: 3,
        meals: "B,D",
        stay: "Riad or hotel",
        stop: { name: "Fes", lat: 34.034653, lng: -5.016193 },
        title: "Fes Medina Full Day",
        description:
          "Full guided day in Fes el-Bali: Chouara Tanneries, Al-Qarawiyyin University, Medersa Bou Inania, and the ancient souks. Evening walk on the medina walls.",
      },
      {
        day: 4,
        meals: "B,D",
        stay: "Riad or hotel",
        driving: "≈4 h",
        distance: "≈200 km",
        stop: { name: "Chefchaouen", lat: 35.169, lng: -5.263 },
        title: "Fes → Volubilis → Meknes → Chefchaouen",
        description:
          "Morning visit to Volubilis — Morocco's best-preserved Roman ruins. Drive to Meknes (the Moroccan Versailles). Continue to Chefchaouen in the Rif Mountains. Arrive by evening.",
      },
      {
        day: 5,
        meals: "B",
        stop: { name: "Chefchaouen", lat: 35.169, lng: -5.263 },
        title: "Chefchaouen Full Day",
        description:
          "Full day in the Blue City. Guided walk through the medina's blue-washed lanes, the Spanish Mosque viewpoint, and the Ras El-Maa waterfall. Tour concludes in Chefchaouen.",
      },
    ],
    faq: [
      { q: "Does this finish in Chefchaouen?", a: "Yes — a one-way journey from Agadir to the blue city over five days, so return transport from Chefchaouen is not included." },
      { q: "What is included?", a: "Private 4x4 transport, an English/French-speaking guide, four nights in a riad or hotel (which one depends on availability), breakfast and dinner every day, and all transfers and tolls. Lunches and tips are not included." },
      { q: "How demanding is the trip?", a: "Easy — it is a private road journey with stops, not a trek." },
      { q: "Where do we stay?", a: "Four nights in a riad or hotel, depending on availability, with dinner each evening and breakfast each morning." },
    ],
    meetingPoint: { lat: 30.4278, lng: -9.5981, name: "Agadir — your hotel or riad" },
    seoTitle: "Private 5-Day Agadir to Chefchaouen Tour",
    seoDescription:
      "5-day tour from Agadir to Morocco's Blue City via Marrakech, Fes, the Roman ruins of Volubilis, and the imperial gates of Meknes. From €228 pp for 6+.",
    featured: false,
  },
  {
    id: "21",
    slug: "agadir-imperial-cities-6day",
    relatedPosts: ["morocco-imperial-cities-route-guide", "7-day-agadir-itinerary-morocco", "fes-medina-travel-guide", "how-many-days-do-you-need-in-morocco"],
    title: "Agadir — All 4 Imperial Cities — 6-Day Grand Tour",
    category: "cultural",
    origin: "agadir",
    difficulty: "easy",
    duration: "6 days / 5 nights",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 18,
    rating: 4.8,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // vehicle-based. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 922 },
      { minPeople: 2, price: 515 },
      { minPeople: 3, price: 422 },
      { minPeople: 4, price: 371 },
      { minPeople: 5, price: 335 },
      { minPeople: 6, price: 303 },
    ],
    price: 922,
    depositAmount: 184,
    heroImage:
      "/gallery/tours-agadir-imperial-cities-6day.jpg",
    gallery: [
      "/gallery/tours-marrakech-to-fes-3day.jpg",
      "/gallery/volubilis-basilica-stork-nest.jpg",
      "/gallery/rabat-hassan-tower-columns.jpg",
      "/gallery/volubilis-arch-of-caracalla-through-arch.jpg",
      "/gallery/volubilis-columns-over-zerhoun-plain.jpg",
      "/gallery/tours-agadir-imperial-cities-6day.jpg",
      "/gallery/fes-medina-dusk-kairaouine-roofs.jpg",
      "/gallery/fes-carpet-shop-stacked-kilims.jpg",
      "/gallery/rabat-mausoleum-mohammed-v-columns.jpg",
      "/gallery/rabat-zellij-tile-fountain.jpg",
      "/gallery/blog-marrakech-medina-complete-guide.jpg",
    ],
    shortDescription:
      "Morocco's four imperial capitals in six days from the Atlantic coast — Marrakech, Meknes, Fes, and Rabat.",
    description:
      "Starting from Agadir, this six-day grand circuit takes in all four of Morocco's imperial cities — Marrakech, Meknes, Fes, and Rabat — each a different chapter of the country's thousand-year history. From the rose city of Marrakech to the labyrinthine medina of Fes, the monumental gates of Meknes, and the UNESCO coastal capital of Rabat. One of the great overland journeys in Africa.",
    highlights: [
      "All 4 Imperial Cities: Marrakech, Meknes, Fes, Rabat",
      "Volubilis Roman ruins (UNESCO World Heritage)",
      "Hassan Tower in Rabat",
      "Chouara Tanneries in Fes",
      "Bab Mansour — the greatest gate in North Africa",
    ],
    includes: [
      "Private 4x4 transport throughout",
      "English/French/Spanish-speaking guide",
      "5 nights in a riad or hotel, depending on availability",
      "Breakfast and dinner daily",
      "All transfers, tolls, and entrance fees",
    ],
    excludes: ["Lunches", "Tips"],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Riad or hotel",
        driving: "≈3 h",
        distance: "≈250 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Agadir → Marrakech",
        description:
          "Depart Agadir in the morning. Drive north to Marrakech (3h). Afternoon medina walk or at leisure. Night in a Marrakech riad or hotel.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Riad or hotel",
        driving: "≈7 h",
        distance: "≈410 km",
        stop: { name: "Midelt", lat: 32.6842, lng: -4.7322 },
        title: "Marrakech → Beni Mellal → Midelt",
        description:
          "Drive north-east from Marrakech along the foot of the Atlas, past Beni Mellal, then up through the Middle Atlas to Midelt for the night, on the high plains between the two Atlas ranges.",
      },
      {
        day: 3,
        meals: "B,D",
        stay: "Riad or hotel",
        driving: "≈5 h",
        distance: "≈250 km",
        stop: { name: "Meknes", lat: 33.893, lng: -5.547 },
        title: "Midelt → Volubilis → Meknes",
        description:
          "Morning at the Volubilis Roman ruins. Afternoon in Meknes: Bab Mansour gate, the royal granaries, and the medina souks. Night in Meknes.",
      },
      {
        day: 4,
        meals: "B,D",
        stay: "Riad or hotel",
        stop: { name: "Fes", lat: 34.034653, lng: -5.016193 },
        title: "Meknes → Fes Full Day",
        description:
          "Full day in Fes el-Bali with an expert guide. Chouara Tanneries, Al-Qarawiyyin, Medersa Bou Inania, and the ancient jewellers' souk. Night in Fes.",
      },
      {
        day: 5,
        meals: "B,D",
        stay: "Riad or hotel",
        driving: "≈3 h",
        distance: "≈200 km",
        stop: { name: "Rabat", lat: 34.021, lng: -6.842 },
        title: "Fes → Rabat",
        description:
          "Drive west to Rabat on the Atlantic coast. Visit the Hassan Tower and Mohammed V Mausoleum, the Kasbah of the Udayas, and the walled medina. Night in Rabat.",
      },
      {
        day: 6,
        meals: "B",
        driving: "≈4 h",
        distance: "≈325 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Rabat → Casablanca → Marrakech",
        description:
          "Optional stop at the Hassan II Mosque in Casablanca (one of the largest mosques in the world, with a 210 m minaret, and the only one in Morocco that non-Muslims can enter, on a guided tour). Continue south to Marrakech. Onward transfer to Agadir or overnight. Tour concludes.",
      },
    ],
    brief: [
      "This tour links all four of Morocco's imperial cities, the cities that have served as the royal capital, in six days from Agadir. Fes was the capital under Idris II in the 9th century, Marrakech was founded by the Almoravids in the 11th, Meknes was Moulay Ismail's capital in the late 17th, and Rabat has been the capital since 1912. The medinas of all four, and the Roman city of Volubilis on the way, are UNESCO World Heritage sites, listed between 1981 (Fes) and 2012 (Rabat).",
      "It is a route of about 1,500 km by private 4x4. Day one is the 250 km motorway run to Marrakech. Day two is the longest, about 410 km and 7 hours along the foot of the Atlas past Beni Mellal and up to Midelt. Day three crosses the Middle Atlas to Volubilis and Meknes, about 250 km. Day four starts with the short drive to Fes for a full guided day in the medina, day five is about 200 km to Rabat on the Atlantic, and day six about 325 km south past Casablanca to Marrakech, where the tour ends; the transfer back to Agadir, another 250 km, can be added.",
      "Entrance fees for the sites on the itinerary are included, and two visits are worth understanding in advance. In Fes, the Al-Qarawiyyin is a working mosque, so non-Muslims see it through its doorways; the Bou Inania madrasa and the Chouara tanneries, seen from the terraces of the leather shops around them, are open to visitors. On day six, the Hassan II Mosque in Casablanca, with its 210 m minaret, is the one mosque in Morocco that non-Muslims can enter, on a guided tour that pauses at prayer times, so tell your guide if you want to go inside and the stop can be timed for it.",
      "Midelt, the stop on night two, sits at about 1,500 m on the high plain between the Middle and High Atlas. Averaged over 2016 to 2025, it runs about 14 °C by day and 2 °C at night in January, when about one night in four drops below freezing, and snow falls on one or two days a month from December to February, so pack a warm layer for those months. Fes is the opposite problem in summer: July and August average 37 to 38 °C by day, so the medina day is best started early. In April, May and October Fes sits at a comfortable 23 to 28 °C. These are modelled averages from ERA5 weather data.",
      "Because the tour is private, the price is per person and set by the size of your group: €922 for one traveller, €515 each for two, €422 for three, €371 for four, €335 for five and €303 each from six people up, for groups of up to 12. Breakfast and dinner are included every day; lunches and tips are not. Pick-up is at your hotel or riad in Agadir.",
    ],
    faq: [
      { q: "What does this six-day tour cover?", a: "Morocco's imperial cities over six days from Agadir, by private 4x4, with all transfers, tolls, and entrance fees included." },
      { q: "What is included?", a: "Private 4x4 transport, an English/French/Spanish-speaking guide, five nights in a riad or hotel (which one depends on availability), breakfast and dinner every day, and all transfers, tolls, and entrance fees. Lunches and tips are not included." },
      { q: "How much walking is there?", a: "Graded easy, but each day involves plenty of walking through medinas and monuments, so comfortable shoes help." },
      { q: "Is it private?", a: "Yes — a private tour for your party of 1 to 12 with your own guide and vehicle." },
    ],
    meetingPoint: { lat: 30.4278, lng: -9.5981, name: "Agadir — your hotel or riad" },
    seoTitle: "6-Day Imperial Cities Tour, Agadir",
    seoDescription: "6 days from Agadir through all four imperial cities: Marrakech, Meknes, Fes and Rabat. Private 4x4, riad or hotel nights. From €303 pp for 6+.",
    featured: false,
  },

  // ─────────────────────────────────────────────
  // NEW HIGH ATLAS / TOUBKAL TREKS
  // ─────────────────────────────────────────────
  {
    id: "30",
    slug: "toubkal-circuit-ifni-lake-6day",
    relatedPosts: ["toubkal-circuit-ifni-lake-cost", "best-multi-day-treks-morocco", "what-to-pack-high-atlas-trek-morocco", "toubkal-weather-by-month"],
    brief: [
      "This is the full ring around the Toubkal massif, and it is a different trip from the summit push that most people book. Six days, four high passes, and the summit saved for the last morning rather than treated as the whole point. You start at Tachedirt, cross Tizi Likemt at 3,555 m, drop to Azib Likemt, work south through Amsouzart, camp beside Lake Ifni at 2,295 m, then cross Tizi n'Ouanoums at 3,664 m to the Toubkal Refuge before summiting on day six.",
      "The walking is substantial and consistent: 4 hours on day one, 6–7 on day two with 1,255 m of ascent and 1,305 m down, 6 on day three, 5 on day four, 6–7 on day five with another 1,370 m of climbing, and 7–8 on the final day including the 4,167 m summit and a 2,430 m descent to Imlil. That is six consecutive days of mountain walking at altitude. It is graded challenging and the grade is honest.",
      "Lake Ifni is the reason to choose this over the standard route. It is the only real lake in the High Atlas, turquoise and set in a bowl of bare rock at 2,295 m, and almost nobody on a summit trek ever sees it. The nights vary too — refuges, village gîtes and camping rather than the same refuge twice — which means you pass through inhabited valleys and grazing land that the Imlil corridor never shows you.",
      "The trek runs for a minimum of two people, so prices start there: €1,007 each for two, €761 for three, €671 for four, €635 for five and €599 at six. That includes the licensed mountain guide, all five nights, every meal on the trek, the mules and muleteers carrying group gear and camp, national park fees and the return transfer from Marrakech. Travel insurance is mandatory and not included, and you bring your own trekking kit and sleeping bag. Tips for the guide, cook and muleteers are separate and customary.",
      "You do not carry your own gear beyond a day pack — the mule team moves camp. What you should bring is genuine hill fitness and broken-in boots. Six days is long enough that small problems become large ones, and the most common reason someone struggles here is footwear rather than fitness. Private group of 2–12.",
    ],
    title: "Toubkal Circuit & Ifni Lake from Marrakech — 6-Day Trek",
    category: "trekking",
    origin: "marrakech",
    difficulty: "challenging",
    duration: "6 days / 5 nights",
    groupSize: "2–12 people",
    tourType: "private",
    reviewCount: 21,
    rating: 4.9,
    // Real ladder, not the derived curve: a solo traveller pays for the whole
    // private guide and vehicle, so solo is far above the shallow premium
    // groupPriceTiers() would assume.
    // EUR 1188 / 948 / 702 / 612 / 576 / 540: the owner raised trips that include the
    // Toubkal summit 20% on 2026-10-09 (was 990 / 790 / 585 / 510 / 480 / 450).
    groupPricing: [
      { minPeople: 2, price: 1007 },
      { minPeople: 3, price: 761 },
      { minPeople: 4, price: 671 },
      { minPeople: 5, price: 635 },
      { minPeople: 6, price: 599 },
    ],
    price: 1007,
    // Owner, 2026-11-24: this trek is not sold solo; two people is the
    // smallest bookable party, so the headline and deposit are the two-person
    // rate (deposit = 20% of it, as on every tour). Was 1247 / 249.
    minPeople: 2,
    depositAmount: 201,
    // Our own photographs, ordered to follow the itinerary: the high approach
    // and azib pastures of days 1-4, the lake the tour is named after, then the
    // Toubkal summit day that closes it. The summit frames are snow and the
    // valley frames are summer — the sequence makes that read as the route
    // changing with altitude and season rather than as mismatched stock.
    heroImage: "/gallery/ifni-lake-from-the-pass.jpg",
    gallery: [
      "/gallery/ifni-mule-approach-toubkal-behind.jpg",
      "/gallery/ifni-cattle-stream-azib.jpg",
      "/gallery/ifni-loaded-mule-high-scree.jpg",
      "/gallery/toubkal-trekkers-below-summit.jpg",
      "/gallery/toubkal-summit-ridge-climbers.jpg",
      "/gallery/toubkal-cirque-refuge-approach.jpg",
    ],
    shortDescription:
      "The full loop around Jbel Toubkal — remote Berber villages, high passes over 3,600 m, the turquoise Lake Ifni, and a summit finale at 4,167 m.",
    description:
      "The Toubkal Circuit is the complete High Atlas traverse — a full ring around the massif that few trekkers ever complete. Over six days you cross four major passes, walk through the remote grazing lands and villages of the Toubkal National Park, camp beside the extraordinary turquoise Lake Ifni, and finish by summiting Jbel Toubkal itself. Far more varied and remote than the standard summit push, it is the connoisseur's Toubkal.",
    highlights: [
      "Camp beside the turquoise Lake Ifni (2,295 m), the Atlas's most beautiful lake",
      "Cross four high passes including Tizi n'Ouanoums (3,664 m) and Tizi Likemt (3,555 m)",
      "Summit Jbel Toubkal (4,167 m) — the highest peak in North Africa",
      "Sleep in remote Berber villages rarely reached by other trekkers",
    ],
    includes: [
      "Professional licensed mountain guide",
      "5 nights accommodation (refuges, village gîtes, and camping)",
      "All meals during the trek",
      "Mules and muleteers for group gear and camp",
      "Toubkal National Park entrance fees",
      "Round-trip transfer from Marrakech",
    ],
    excludes: [
      "Travel insurance (mandatory)",
      "Personal trekking equipment and sleeping bag",
      "Tips for guide, cook, and muleteers",
      "Crampons and ice axe in winter (rental available)",
    ],
    itinerary: [
      {
        day: 1,
        meals: "L,D",
        stay: "Village gîte",
        walking: "4 h",
        driving: "1.5 h",
        ascent: "+560 m",
        stop: { name: "Tachedirt", lat: 31.15589, lng: -7.84377 },
        title: "Marrakech → Imlil → Tachedirt (2,300 m)",
        description:
          "Transfer from Marrakech to Imlil (1h30). Trek through the Imenane Valley past terraced fields and Berber villages to Tachedirt. Around 5 hours walking.",
      },
      {
        day: 2,
        meals: "B,L,D",
        stay: "Wild camp",
        walking: "6–7 h",
        ascent: "+1,255 m / −1,305 m",
        stop: { name: "Azib Likemt", lat: 31.11187, lng: -7.8126 },
        title: "Tachedirt → Tizi Likemt (3,555 m) → Azib Likemt (2,250 m)",
        description:
          "Climb the Tizi Likemt pass with sweeping High Atlas views, then descend into the high summer grazing pastures of Azib Likemt. 6–7 hours.",
      },
      {
        day: 3,
        meals: "B,L,D",
        stay: "Village gîte",
        walking: "6 h",
        distance: "≈14 km",
        stop: { name: "Amsouzart", lat: 31.01563, lng: -7.83254 },
        title: "Azib Likemt → Tizi n'Ourai → Amsouzart (1,740 m)",
        description:
          "Follow the Ourai river, cross a scenic pass, and descend to the welcoming village of Amsouzart for an overnight in a family gîte. Around 6 hours.",
      },
      {
        day: 4,
        meals: "B,L,D",
        stay: "Wild camp",
        walking: "5 h",
        ascent: "+555 m",
        stop: { name: "Lake Ifni", lat: 31.03143, lng: -7.88349 },
        title: "Amsouzart → Lake Ifni (2,295 m)",
        description:
          "A gradual climb brings you to the turquoise Lake Ifni, set dramatically among steep peaks. Afternoon at leisure by the water. 4–5 hours.",
      },
      {
        day: 5,
        meals: "B,L,D",
        stay: "Mountain refuge",
        walking: "6–7 h",
        ascent: "+1,370 m / −460 m",
        stop: { name: "Toubkal Refuge", lat: 31.063483, lng: -7.937584 },
        title: "Lake Ifni → Tizi n'Ouanoums (3,664 m) → Toubkal Refuge (3,207 m)",
        description:
          "A steep, rocky ascent to the Ouanoums pass overlooking the lake, then a descent to the Toubkal Refuge. Early night before summit day. Around 6 hours.",
      },
      {
        day: 6,
        meals: "B",
        walking: "7–8 h",
        driving: "1.5 h",
        ascent: "+960 m / −2,430 m",
        stop: { name: "Jbel Toubkal Summit", lat: 31.060297, lng: -7.915258 },
        title: "Summit Toubkal (4,167 m) → Imlil → Marrakech",
        description:
          "Pre-dawn ascent via the South Cirque to the roof of North Africa at sunrise. Descend to Imlil and transfer back to Marrakech. A long, rewarding final day.",
      },
    ],
    faq: [
      { q: "How hard is the Ifni Lake circuit?", a: "It is graded challenging — six days in the high Toubkal massif including the summit and the remote Lake Ifni side, with several consecutive days on rough ground at altitude. Fitness and some prior trekking help." },
      { q: "Where do we sleep over the six days?", a: "A mix of mountain refuges, village gîtes, and camping, all with meals included during the trek. A sleeping bag is not provided." },
      { q: "Do I carry my own gear?", a: "No — mules and muleteers carry the group gear and camp, so you walk with a daypack. Personal trekking equipment and a sleeping bag are your own." },
      { q: "What is required but not included?", a: "Travel insurance is mandatory and not included, along with personal trekking equipment and tips for the guide, cook, and muleteers." },
    ],
    meetingPoint: { lat: 31.1369, lng: -7.9169, name: "Imlil Village, Atlas Mountains" },
    seoTitle: "6-Day Toubkal Circuit Trek via Lake Ifni",
    seoDescription:
      "The complete 6-day Toubkal circuit from Marrakech — high passes, the turquoise Lake Ifni, and the Jbel Toubkal summit (4,167 m). From €599 pp for 6+.",
    featured: false,
  },
  {
    id: "31",
    slug: "toubkal-summit-2day-marrakech",
    relatedPosts: ["toubkal-2-day-trek-cost", "how-to-climb-toubkal-in-2-days", "toubkal-2-day-vs-4-day-which-trek", "how-hard-is-toubkal-difficulty-guide"],
    brief: [
      "Two days is the shortest honest way to stand on top of North Africa. Day one is a 1.5-hour drive from Marrakech to Imlil and then roughly five hours of walking to the Toubkal Refuge at 3,207 m, climbing about 1,470 m past the Sidi Chamharouch shrine. Day two starts before dawn: 960 m up to the 4,167 m summit, then the whole 2,430 m descent to Imlil and the drive back. Seven to eight hours of walking on the second day, most of it downhill on loose ground.",
      "The thing worth understanding before booking is that there is no acclimatisation day. You sleep one night at 3,207 m and summit the next morning, which is a real ascent profile rather than a gentle one. Walkers who are comfortable with a long hill day at home generally manage it; walkers who have never been above 3,000 m sometimes feel the altitude on the final slope. If you have the time, the 4-day version builds in acclimatisation and is the better trek — this one exists for people who do not.",
      "Price runs on a group ladder because the guide and the transfer cost the same whether one person walks or six. Solo is €514. Two people pay €313 each, three €300, four €287, five €274, and at six it falls to €258 per person. That figure covers the licensed mountain guide, the refuge night, all meals on the mountain, national park fees and return transport from Marrakech — so the number quoted is the number you pay, not a base rate with the mountain costs added later.",
      "Not included: travel insurance, which is mandatory, your own boots and layers, tips for the guide, and crampons and an ice axe if you are going in winter. Those last are rentable in Imlil. Between roughly November and April the summit becomes a snow climb and the trek is a genuinely different proposition — still very doable with the right kit, but not the same walk as the one in the photographs.",
      "The group is yours alone. This is a private trek for 2–12 people, so the pace is set by your party rather than by strangers, and the guide can turn a group around or slow it down without negotiating with anyone else's schedule. On a two-day summit with no spare day, that flexibility is worth more than it sounds.",
    ],
    title: "Mount Toubkal Express — 2-Day Summit from Marrakech",
    category: "trekking",
    origin: "marrakech",
    difficulty: "challenging",
    duration: "2 days / 1 night",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 34,
    rating: 4.7,
    // Real ladder, not the derived curve: a solo trekker pays for the whole
    // private guide and vehicle, so solo is ~2x the two-person rate rather
    // than the shallow premium groupPriceTiers() would assume.
    // EUR 514 / 313 / 300 / 287 / 274 / 258: +EUR 59 pp per refuge night (1 night) on 2026-11-13,
    // after the Toubkal refuge raised its prices. Before that, 455 / 254 / 241 / 228 / 215 / 199 after the owner raised Toubkal treks 30% on 2026-10-09
    // (was 350 / 195 / 185 / 175 / 165 / 153).
    groupPricing: [
      { minPeople: 1, price: 514 },
      { minPeople: 2, price: 313 },
      { minPeople: 3, price: 300 },
      { minPeople: 4, price: 287 },
      { minPeople: 5, price: 274 },
      { minPeople: 6, price: 258 },
    ],
    price: 514,
    depositAmount: 103,
    // Real photos from our Toubkal departures. A different selection from the
    // 4-day tour so the two pages don't look identical — this focuses on the
    // fast summit push: the snow slope, the ridge, and the summit ridge climbers.
    heroImage: "/gallery/toubkal-summit-panorama-ridges.jpg",
    gallery: [
      "/gallery/toubkal-trekker-snow-slope.jpg",
      "/gallery/toubkal-final-snow-slope-dawn.jpg",
      "/gallery/toubkal-summit-group-pyramid.jpg",
          "/gallery/toubkal-national-park-entrance-sign.jpg",
      "/gallery/toubkal-trail-waterfall-gorge.jpg",
      "/gallery/toubkal-refuge-approach-trekkers.jpg",
      "/gallery/toubkal-valley-trail-trekkers.jpg",
      "/gallery/toubkal-national-park-sign-trilingual.jpg",
],
    shortDescription:
      "The fastest way to the roof of North Africa — summit Jbel Toubkal (4,167 m) in a focused two-day ascent from Marrakech.",
    description:
      "Short on time but determined to stand on the highest point in North Africa? The 2-day Toubkal ascent is the most direct route to the summit. Drive from Marrakech to Imlil, trek up to the Toubkal Refuge past the Sidi Chamharouch shrine on day one, then make the pre-dawn summit push on day two before descending all the way back to Marrakech. It is demanding — with no acclimatisation day — so a good level of fitness is essential, but it delivers the whole Toubkal experience in a single weekend.",
    highlights: [
      "Summit Jbel Toubkal (4,167 m) in just two days from Marrakech",
      "Overnight in the Toubkal Refuge at 3,207 m",
      "Pass the Sidi Chamharouch shrine and its waterfall",
      "Sunrise panorama across the entire High Atlas range",
    ],
    includes: [
      "Professional licensed mountain guide",
      "1 night in the Toubkal Refuge",
      "All meals during the trek",
      "Toubkal National Park entrance fees",
      "Round-trip transfer from Marrakech",
    ],
    excludes: [
      "Travel insurance (mandatory)",
      "Personal trekking equipment",
      "Tips for the guide",
      "Crampons and ice axe in winter (rental available)",
      "Sleeping bag (rent one in Imlil, 50–100 dirhams a day)",
    ],
    itinerary: [
      {
        day: 1,
        meals: "L,D",
        stay: "Mountain refuge",
        walking: "5 h",
        driving: "1.5 h",
        ascent: "+1,470 m",
        // Imlil is where the road ends and the walking starts — the pin the
        // customer recognises. Coordinate from Wikipedia (31°07′35″N 7°55′04″W).
        extraStops: [{ name: "Imlil", lat: 31.1369, lng: -7.9169 }],
        stop: { name: "Toubkal Refuge", lat: 31.063483, lng: -7.937584 },
        title: "Marrakech → Imlil → Toubkal Refuge (3,207 m)",
        description:
          "Early transfer from Marrakech to Imlil (1h30). Trek up the Aït Mizane valley past the Sidi Chamharouch shrine to the Toubkal Refuge. 4–5 hours walking. Dinner and early night.",
      },
      {
        day: 2,
        meals: "B",
        walking: "7–8 h",
        driving: "1.5 h",
        ascent: "+960 m / −2,430 m",
        stop: { name: "Jbel Toubkal Summit", lat: 31.060297, lng: -7.915258 },
        title: "Summit Toubkal (4,167 m) → Imlil → Marrakech",
        description:
          "Pre-dawn start for the summit via the South Cirque (around 3 hours up). Sunrise from the roof of North Africa, then descend to the refuge for lunch and continue down to Imlil (4–5 hours total descent). Transfer back to Marrakech.",
      },
    ],
    faq: [
      { q: "Is two days really enough to climb Toubkal?", a: "It is enough to summit, and fit walkers do it regularly. What it does not give you is time to acclimatise — you go from Marrakech to 4,167 metres in around thirty hours. If you have hillwalking experience and a tight schedule it works; for a first time at altitude the 4-day is the safer choice." },
      { q: "What does day one involve?", a: "An early transfer from Marrakech to Imlil, about an hour and a half, then four to five hours walking up the Aït Mizane valley past the Sidi Chamharouch shrine to the Toubkal Refuge at 3,207 metres. Dinner at the refuge and an early night before the summit start." },
      { q: "How hard is the descent?", a: "Longer than people expect. After the summit you come back down to the refuge and continue to Imlil — four to five hours of descent in total, on loose ground, on tired legs. This is where knees complain, and it is worth training for specifically." },
      { q: "Can I do this trek in winter?", a: "Only with winter equipment and a guide qualified for those conditions. From roughly November to April the upper route is snow-covered and requires crampons, an ice axe and the skills to use them. It becomes a mountaineering trip rather than a walk." },
      { q: "What time is the pickup in Marrakech?", a: "Between 8 and 9 am in Marrakech. From there it is about an hour and a half to Imlil, where the walk to the refuge begins." },
      { q: "What is the Toubkal Refuge like?", a: "You sleep in dormitories. The refuge is heated, has hot water, and blankets are provided. All meals on the trek are included." },
      { q: "Is a sleeping bag included?", a: "No. The refuge provides blankets, and if you want a sleeping bag as well you can rent one in Imlil, where the trek starts, for 50 to 100 dirhams a day." },
      { q: "Is there a mule to carry the bags?", a: "No. The 2-day trek does not include a mule, so you carry your own pack up the 1,470 m to the refuge. Keep it to what you need for one night: the blankets are there and the meals are included." },
      { q: "What should I bring?", a: "Broken-in trail boots with ankle support; layers rather than bulk, with a fleece or light down jacket and a waterproof shell; a sun hat, SPF 50 sunscreen and sunglasses; a 20 to 30 litre pack and 2 litres of water. From November to April you also need crampons and an ice axe, rented in Imlil. Our [Toubkal packing list](/en/blog/what-to-pack-high-atlas-trek-morocco) has the details." },
      { q: "When is the best time for the 2-day climb?", a: "April to October, with the most settled weather from May to September. From November to April the summit is under snow and ice and the climb needs crampons and an ice axe; see the winter question above." },
    ],
    meetingPoint: { lat: 31.1369, lng: -7.9169, name: "Imlil Village, Atlas Mountains" },
    seoTitle: "2-Day Toubkal Trek from Marrakech",
    seoDescription: "Reach North Africa’s highest peak in two days. Private trek, overnight at the Toubkal Refuge. From €258 pp for 6+. Licensed Berber guides.",
    featured: true,
  },
  {
    id: "32",
    slug: "toubkal-aguelzim-pass-3day",
    relatedPosts: ["toubkal-2-day-vs-4-day-which-trek", "how-hard-is-toubkal-difficulty-guide", "toubkal-guide-cost", "altitude-sickness-toubkal-guide"],
    title: "Toubkal via Aguelzim Pass from Marrakech — 3-Day Trek",
    category: "trekking",
    origin: "marrakech",
    difficulty: "challenging",
    duration: "3 days / 2 nights",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 18,
    rating: 4.8,
    // Real ladder, not the derived curve: a solo traveller pays for the whole
    // private guide and vehicle, so solo is far above the shallow premium
    // groupPriceTiers() would assume.
    // EUR 839 / 452 / 410 / 397 / 384 / 358: +EUR 59 pp per refuge night (1 night; night 1 is
    // a village gîte, no camping) on 2026-11-13, after the Toubkal refuge raised its prices. Before that, 780 / 393 / 351 / 338 / 325 / 299 after the owner raised Toubkal treks 30% on 2026-10-09
    // (was 600 / 302 / 270 / 260 / 250 / 230).
    groupPricing: [
      { minPeople: 1, price: 839 },
      { minPeople: 2, price: 452 },
      { minPeople: 3, price: 410 },
      { minPeople: 4, price: 397 },
      { minPeople: 5, price: 384 },
      { minPeople: 6, price: 358 },
    ],
    price: 839,
    depositAmount: 168,
    heroImage:
      "/gallery/tours-toubkal-aguelzim-pass-3day.jpg",
    gallery: [
      "/gallery/category-hero-mgoun-massif.jpg",
      "/gallery/category-hero-atlas-ridge.jpg",
      "/gallery/trekking-group-scree-slope-summer.jpg",
      "/gallery/destination-hero-toubkal-snow.jpg",
    ],
    shortDescription:
      "The scenic route to the summit — through the Azzaden Valley, past the Ighouliden waterfalls, over the Aguelzim Pass (3,560 m) to Toubkal.",
    description:
      "This three-day route takes the quieter, more beautiful back way to Toubkal. Instead of the direct Aït Mizane valley, you trek into the wild Azzaden Valley, past the Ighouliden waterfalls and the Azib Tamsoult meadows, then cross the dramatic Aguelzim Pass (3,560 m) to reach the Toubkal Refuge. The final day is the summit push. It is a more rewarding and scenic approach than the standard route, with real high-mountain variety. Note: the Aguelzim pass is only passable roughly May–October.",
    highlights: [
      "Trek the wild Azzaden Valley — quieter and greener than the standard route",
      "Pass the spectacular Ighouliden (Tamsoult) waterfalls",
      "Cross the high Aguelzim Pass at 3,560 m",
      "Summit Jbel Toubkal (4,167 m), the highest peak in North Africa",
    ],
    includes: [
      "Professional licensed mountain guide",
      "1 night in a village gîte in the Azzaden valley and 1 night in the Toubkal Refuge",
      "All meals during the trek",
      "Mule porter for group gear",
      "Toubkal National Park entrance fees",
      "Round-trip transfer from Marrakech",
    ],
    excludes: [
      "Travel insurance (mandatory)",
      "Personal trekking equipment",
      "Tips for guide and porter",
      "Crampons and ice axe in winter (rental available)",
    ],
    itinerary: [
      {
        day: 1,
        meals: "L,D",
        stay: "Village gîte",
        walking: "5–6 h",
        driving: "1.5 h",
        ascent: "+900 m",
        // Was 31.09,-7.95, which the DEM reads at 3,210 m — a ridge, not the
        // valley floor the day actually ends on. Refuge Azib Tamsoult (OSM)
        // reads 2,203 m, which matches a refuge below the Tizi n'Mzik.
        stop: { name: "Azib Tamsoult", lat: 31.097544, lng: -7.966532 },
        title: "Marrakech → Imlil → Azzaden Valley (Azib Tamsoult)",
        description:
          "Transfer from Marrakech to Imlil. Trek over the Tizi n'Mzik pass (2,450 m) into the Azzaden Valley, past the Ighouliden waterfalls to a village gîte near Azib Tamsoult. Around 6 hours.",
      },
      {
        day: 2,
        meals: "B,L,D",
        stay: "Mountain refuge",
        walking: "6–7 h",
        ascent: "+1,100 m",
        stop: { name: "Toubkal Refuge", lat: 31.063483, lng: -7.937584 },
        title: "Azzaden → Aguelzim Pass (3,560 m) → Toubkal Refuge (3,207 m)",
        description:
          "A stiff climb out of the Azzaden Valley over the Aguelzim Pass, with big views of the western Atlas, then a descent to the Toubkal Refuge. Around 6–7 hours. Early night before the summit.",
      },
      {
        day: 3,
        meals: "B",
        walking: "7 h",
        driving: "1.5 h",
        ascent: "+960 m / −2,430 m",
        stop: { name: "Jbel Toubkal Summit", lat: 31.060297, lng: -7.915258 },
        title: "Summit Toubkal (4,167 m) → Imlil → Marrakech",
        description:
          "Pre-dawn ascent via the South Cirque to the summit at sunrise. Long descent all the way back to Imlil (via the refuge), then transfer to Marrakech. A demanding but unforgettable final day.",
      },
    ],
    faq: [
      { q: "How hard is this compared with the standard Toubkal route?", a: "It is graded challenging. The difficulty is not technical climbing but the high Aguelzim Pass (3,560 m) on the approach plus the summit at 4,167 m, so altitude is the main test. It is a more scenic, quieter way in." },
      { q: "Where do we stay?", a: "Night one is in a village gîte in the Azzaden valley near Azib Tamsoult; night two is in the Toubkal Refuge — a working hut with shared bunks, blankets and communal meals. There is no camping on this trek. Bring a sleeping bag liner and head torch." },
      { q: "Do I carry all my gear?", a: "No — a mule porter carries the group gear, so you carry only a daypack. Personal trekking equipment is your own." },
      { q: "Is travel insurance required?", a: "Yes, it is mandatory for this trek and not included. Tips for the guide and porter are also not included." },
    ],
    meetingPoint: { lat: 31.1369, lng: -7.9169, name: "Imlil Village, Atlas Mountains" },
    seoTitle: "3-Day Toubkal Trek, Aguelzim Pass",
    seoDescription:
      "Climb Toubkal (4,167 m) the scenic way — 3 days via the Azzaden Valley, Ighouliden waterfalls and the Aguelzim Pass (3,560 m). From €358 pp for 6+.",
    featured: false,
  },
  {
    id: "33",
    slug: "toubkal-three-peaks-4000m-3day",
    relatedPosts: ["toubkal-2-day-vs-4-day-which-trek", "toubkal-three-peaks-trek-cost", "altitude-sickness-toubkal-guide", "how-hard-is-toubkal-difficulty-guide"],
    title: "Toubkal Three 4,000 m Peaks from Marrakech — 3-Day Challenge",
    category: "trekking",
    origin: "marrakech",
    difficulty: "expert",
    duration: "3 days / 2 nights",
    groupSize: "1–10 people",
    tourType: "private",
    reviewCount: 12,
    rating: 4.9,
    // Real ladder, not the derived curve: a solo traveller pays for the whole
    // private guide and vehicle, so solo is far above the shallow premium
    // groupPriceTiers() would assume.
    // EUR 898 / 511 / 469 / 456 / 443 / 417: +EUR 59 pp per refuge night (2 nights) on 2026-11-13,
    // after the Toubkal refuge raised its prices. Before that, 780 / 393 / 351 / 338 / 325 / 299 after the owner raised Toubkal treks 30% on 2026-10-09
    // (was 600 / 302 / 270 / 260 / 250 / 230).
    groupPricing: [
      { minPeople: 1, price: 898 },
      { minPeople: 2, price: 511 },
      { minPeople: 3, price: 469 },
      { minPeople: 4, price: 456 },
      { minPeople: 5, price: 443 },
      { minPeople: 6, price: 417 },
    ],
    price: 898,
    depositAmount: 180,
    heroImage:
      "/gallery/destination-hero-toubkal-snow.jpg",
    gallery: [
      "/gallery/category-hero-atlas-ridge.jpg",
      "/gallery/category-hero-mgoun-massif.jpg",
      "/gallery/guided-group-mountain-trail.jpg",
      "/gallery/trek-group-descending-scree.jpg",
      "/gallery/summit-ridge-arms-wide-atlas.jpg",
    ],
    shortDescription:
      "Bag three of the High Atlas's 4,000 m summits in three days — Ras Ouanoukrim, Timesguida, and Jbel Toubkal.",
    description:
      "For strong, experienced trekkers, this is the ultimate High Atlas challenge: three 4,000-metre summits in three days. From the Toubkal Refuge you climb the twin peaks of Ouanoukrim — Timesguida (4,089 m) and Ras (4,083 m) — before the grand finale on Jbel Toubkal (4,167 m) itself. With limited time to acclimatise and 1,000 m of ascent on consecutive days, it demands genuine fitness and mountain experience, but rewards you with three of the highest points in North Africa.",
    highlights: [
      "Summit three 4,000 m peaks: Timesguida (4,089 m), Ras Ouanoukrim (4,083 m) & Toubkal (4,167 m)",
      "One of the toughest and most rewarding treks in the High Atlas",
      "Base from the Toubkal Refuge at 3,207 m",
      "Sunrise summits and vast views to the Sahara and Anti-Atlas",
    ],
    includes: [
      "Professional licensed mountain guide (high-altitude qualified)",
      "2 nights in the Toubkal Refuge",
      "All meals during the trek",
      "Mule porter for group gear",
      "Toubkal National Park entrance fees",
      "Round-trip transfer from Marrakech",
    ],
    excludes: [
      "Travel insurance with altitude cover (mandatory)",
      "Personal trekking equipment",
      "Tips for guide and porter",
      "Crampons and ice axe in winter (rental available)",
    ],
    itinerary: [
      {
        day: 1,
        meals: "L,D",
        stay: "Mountain refuge",
        walking: "5 h",
        driving: "1.5 h",
        ascent: "+1,470 m",
        // Imlil is where the road ends and the walking starts — the pin the
        // customer recognises. Coordinate from Wikipedia (31°07′35″N 7°55′04″W).
        extraStops: [{ name: "Imlil", lat: 31.1369, lng: -7.9169 }],
        stop: { name: "Toubkal Refuge", lat: 31.063483, lng: -7.937584 },
        title: "Marrakech → Imlil → Toubkal Refuge (3,207 m)",
        description:
          "Transfer from Marrakech to Imlil. Trek up the Aït Mizane valley past Sidi Chamharouch to the Toubkal Refuge. 4–5 hours. Acclimatisation and rest before two big summit days.",
      },
      {
        day: 2,
        meals: "B,L,D",
        stay: "Mountain refuge",
        walking: "7–8 h",
        distance: "≈9 km",
        ascent: "+880 m",
        stop: { name: "Ouanoukrim", lat: 31.04154, lng: -7.9458 },
        title: "Ouanoukrim — Timesguida (4,089 m) & Ras (4,083 m)",
        description:
          "Ascend to the Tizi n'Ouanoums area and climb the twin Ouanoukrim summits, Timesguida and Ras, both over 4,000 m. Return to the Toubkal Refuge for the night. A demanding full day.",
      },
      {
        day: 3,
        meals: "B",
        walking: "6 h",
        driving: "1.5 h",
        ascent: "+960 m / −2,430 m",
        stop: { name: "Jbel Toubkal Summit", lat: 31.060297, lng: -7.915258 },
        title: "Summit Toubkal (4,167 m) → Imlil → Marrakech",
        description:
          "Final summit push up Jbel Toubkal via the South Cirque at sunrise — the highest of the three. Long descent to Imlil and transfer back to Marrakech.",
      },
    ],
    faq: [
      { q: "Who is this three-peaks route for?", a: "Experienced trekkers — it is graded expert, linking three 4,000 m summits in the Toubkal massif over three days. You should already be comfortable at altitude and on sustained ascents." },
      { q: "Do I need special equipment?", a: "In winter, crampons and an ice axe are required (rental available) and the guide is high-altitude qualified. Personal trekking equipment is your own, and travel insurance with altitude cover is mandatory." },
      { q: "Where do we stay?", a: "Two nights in the Toubkal Refuge with all trek meals included. It is a working mountain hut — shared bunks and cold nights." },
      { q: "Do I carry my own gear?", a: "No — a mule porter carries the group gear to the refuge, so you climb with a daypack on summit days." },
    ],
    meetingPoint: { lat: 31.1369, lng: -7.9169, name: "Imlil Village, Atlas Mountains" },
    seoTitle: "3-Day Toubkal Three Peaks 4,000 m Trek",
    seoDescription:
      "Summit three 4,000 m High Atlas peaks in 3 days — Timesguida (4,089 m), Ras Ouanoukrim (4,083 m) and Toubkal (4,167 m). From €417 pp for 6+.",
    featured: false,
  },
  {
    id: "34",
    slug: "marrakech-food-market-tour",
    relatedPosts: ["morocco-food-guide-what-to-eat", "moroccan-mint-tea-ceremony-guide"],
    title: "Marrakech Food & Market Tour — Half-Day Culinary Walk",
    category: "day-tours",
    origin: "marrakech",
    difficulty: "easy",
    isDayTour: true,
    duration: "Half day (4 hours)",
    groupSize: "1–8 people",
    tourType: "private",
    reviewCount: 34,
    rating: 4.9,
    // Flat €100 per person whatever the group size (owner, 2026-10-04).
    groupPricing: [{ minPeople: 1, price: 100 }],
    price: 100,
    depositAmount: 25,
    heroImage:
      "/gallery/tours-marrakech-food-market-tour.jpg",
    gallery: [
      "/gallery/blog-what-to-pack-desert-tour-morocco.jpg",
      "/gallery/blog-morocco-food-guide-what-to-eat.jpg",
      "https://images.unsplash.com/photo-1596750320291-a082a23dcc19?w=1200&q=85",
    ],
    shortDescription:
      "Walk the spice souks and market stalls of the medina with a local guide, tasting as you go, then cook a tagine from scratch.",
    description:
      "Marrakech is the culinary capital of Morocco, and this half-day walk is built around that fact. Start in Rahba Kedima, the spice square, learning to tell real saffron from dyed imitations and the dozen-plus spices that go into ras el hanout. Move through the food souks tasting olives, dates, msemen, and fresh-pressed orange juice. Finish at a local family kitchen for a hands-on tagine and Moroccan mint tea lesson — you eat what you cook.",
    highlights: [
      "Rahba Kedima spice square — real saffron vs. dyed imitations",
      "Guided tastings through the medina's working food souks",
      "Hands-on tagine cooking class with a local family",
      "Moroccan mint tea ceremony, the proper way",
    ],
    includes: [
      "Local English-speaking food guide",
      "All tastings along the route",
      "Cooking class ingredients and instruction",
      "Full tagine lunch you help prepare",
      "Mint tea ceremony",
    ],
    excludes: ["Hotel pickup outside the medina", "Tips for guide and host family"],
    itinerary: [
      {
        day: 1,
        meals: "L",
        walking: "4 h (on foot)",
        title: "Half Day — Medina Markets & Cooking Class",
        description:
          "Meet at Rahba Kedima spice square at 9:30 am. Guided walk through the spice and food souks with tastings (90 minutes). With your guide, you buy the ingredients for your class at the market stalls. Continue to a local family kitchen for a hands-on tagine cooking class. Sit down to the tagine you cooked, finished with mint tea. Finish by 1:30 pm.",
      },
    ],
    meetingPoint: { lat: 31.6316, lng: -7.9868, name: "Rahba Kedima Spice Square, Marrakech Medina" },
    seoTitle: "Marrakech Food and Market Guided Tour",
    seoDescription: "Half-day Marrakech food tour: taste your way through the spice souks, then cook a real tagine with a local family. Private, with a local guide. €100 per person.",
    faq: [
      { q: "Is this tour suitable for vegetarians?", a: "Yes. The cooking class and tastings can be fully vegetarian on request — let us know when booking. Most of the souk tastings (olives, dates, spices, fresh juice) are vegetarian by default." },
      { q: "Do we need to arrive hungry?", a: "Come with an appetite but not empty-handed — the walk includes a dozen small tastings before you even reach the cooking class, so pace yourself, and skip a big breakfast." },
      { q: "How is this different from a regular medina tour?", a: "A general medina tour covers monuments and history. This one is built entirely around food — where locals actually shop and eat, not the tourist-facing stalls near Jemaa el-Fnaa — and ends with you cooking, not just watching. That said, we are flexible: if there is something you would like to taste or see, tell us when you book." },
    ],
    featured: false,
  },
  {
    id: "35",
    slug: "merzouga-stargazing-desert-tour",
    relatedPosts: ["merzouga-travel-guide", "how-many-days-sahara-desert-morocco", "sahara-desert-facts", "luxury-vs-standard-desert-camp-morocco", "morocco-desert-camp-what-its-really-like", "morocco-desert-in-winter-guide"],
    brief: [
      "This is the shortest way from Marrakech to a properly dark desert sky. After the sunset camel trek and dinner, the evening is yours at camp under one of the darkest skies in North Africa. There is no telescope and no guided session; on a clear night you do not need either, because the Milky Way, the brighter planets and the constellations are all there to the naked eye.",
      "The reason it works at Erg Chebbi specifically is distance from anything electric. There is no city glow in any direction, so the Milky Way is visible to the naked eye on a clear night — not as a faint smudge but as a structure across the sky. That is rarer than people expect; most of Europe has nowhere left that dark.",
      "The trade is the drive. Erg Chebbi is roughly 560 km and about 8 hours from Marrakech, each way, and this is a two-day trip — so it is one long driving day, one night at camp, and one long driving day back. Day one arrives for the camel trek and dinner; day two is sunrise over the dunes and the return. Anyone who would rather break that up should look at a 3- or 4-day desert itinerary instead.",
      "Per person: €518 solo, €260 for two, €191 for three, €160 for four, €139 for five and €121 at six. Included are return transport from Marrakech, the sunset camel trek, the camp night, and dinner and breakfast. Lunch en route is not included, though there are stops, and travel insurance and tips are separate.",
      "Two practical points. Moon phase matters more than season — a full moon washes out the fainter stars, so if the Milky Way is the reason you are coming, book around a new moon. And desert nights are cold from autumn through spring, colder than most visitors plan for; the sky is best from outside, sitting still, well after dark. Bring a warm layer you would consider excessive. Private group of 2–10.",
    ],
    title: "Merzouga Stargazing from Marrakech — 2-Day Dark Sky Desert Tour",
    category: "desert",
    origin: "marrakech",
    difficulty: "easy",
    duration: "2 days / 1 night",
    groupSize: "1–10 people",
    tourType: "private",
    reviewCount: 21,
    rating: 4.9,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // vehicle-based. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 518 },
      { minPeople: 2, price: 260 },
      { minPeople: 3, price: 191 },
      { minPeople: 4, price: 160 },
      { minPeople: 5, price: 139 },
      { minPeople: 6, price: 121 },
    ],
    price: 518,
    depositAmount: 104,
    heroImage:
      "/gallery/camel-riders-sunset-silhouette.jpg",
    gallery: [
      "/gallery/category-hero-medina-doorway.jpg",
      "/gallery/blog-what-to-pack-desert-tour-morocco.jpg",
      "/gallery/category-hero-atlas-ridge.jpg",
      "/gallery/desert-campfire-night-guests.jpg",
      "/gallery/camels-couched-camp-dawn.jpg",
    ],
    shortDescription:
      "Camel trek into Erg Chebbi at sunset, then a night at camp under one of the darkest skies in North Africa, with the Milky Way visible to the naked eye on clear nights.",
    description:
      "Erg Chebbi sits far enough from any city that the Milky Way is visible to the naked eye on a clear night — this trip is built around that fact rather than treating it as a bonus. After the sunset camel trek and dinner at camp, the night sky is yours: on a clear, moonless night the Milky Way, the brighter planets and the constellations are all visible to the naked eye, with no telescope needed. Best October through May, when the desert night sky is at its clearest and the heat has dropped enough to sit outside comfortably for hours.",
    highlights: [
      "Naked-eye stargazing from camp — the Milky Way on clear, moonless nights",
      "Sunset camel trek into the Erg Chebbi dunes",
      "One night in a traditional Berber desert camp, far from any light pollution",
      "Best desert night sky in Morocco — no city glow in any direction",
    ],
    includes: [
      "Round-trip transport from Marrakech",
      "Camel trek at sunset",
      "1 night desert camp accommodation",
      "Dinner and breakfast at camp",
    ],
    excludes: [
      "Travel insurance",
      "Lunch en route (stops available)",
      "Tips for guide and camp crew",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Desert camp",
        driving: "≈8 h",
        distance: "≈560 km",
        stop: { name: "Erg Chebbi, Merzouga", lat: 31.138236, lng: -3.970775 },
        title: "Marrakech → Erg Chebbi Desert Camp",
        description:
          "Depart Marrakech early, crossing the High Atlas and the Draa Valley to Merzouga. Sunset camel trek into the Erg Chebbi dunes. Dinner at camp, then the night sky once full darkness falls.",
      },
      {
        day: 2,
        meals: "B",
        driving: "≈8 h",
        distance: "≈560 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Sunrise → Merzouga → Marrakech",
        description:
          "Optional sunrise viewing over the dunes. Breakfast at camp, camel or 4x4 transfer back to Merzouga, and the return drive to Marrakech, arriving evening.",
      },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    seoTitle: "Merzouga Stargazing Desert Tour",
    seoDescription: "2-day Marrakech to Merzouga stargazing tour — sunset camel trek and a night under dark skies in an Erg Chebbi desert camp. From €121 pp for 6+.",
    faq: [
      { q: "Do I need my own astronomy knowledge or equipment?", a: "No. There is no telescope and no guided session on this tour; the sky at camp is dark enough to enjoy with the naked eye. A stargazing app on your phone helps you put names to what you see." },
      { q: "What's the best time of year for this tour?", a: "October through May. The sky is clearest and the desert night is cool enough to sit outside comfortably; summer nights are still starry but far hotter." },
      { q: "What happens if it's cloudy?", a: "Clear skies in Erg Chebbi are the norm outside of rare winter storm systems, but if cloud cover hides the sky, the camp experience, camel trek, and dinner still go ahead as planned." },
      { q: "What will I actually be able to see?", a: "With no light pollution for tens of kilometres, the Milky Way is visible to the naked eye from roughly March to October, along with the major planets and, in a good year, meteor showers. Moon phase matters more than season — a full moon washes out the fainter detail, so check the calendar if the night sky is the reason you are booking." },
      { q: "Is there a telescope, or is this naked-eye?", a: "It is naked-eye: there is no telescope and no guided session. The dunes are dark enough that most of what makes the night memorable needs neither. Bring binoculars if you have them; they show more of the Milky Way's structure than people expect." },
      { q: "Will the camp lights spoil it?", a: "The generator goes off at night, which is deliberate. Once it does, the camp is genuinely dark — that is the whole reason to sleep out there rather than in Merzouga town." },
    ],
    featured: false,
  },
  {
    id: "36",
    slug: "azzaden-valley-2day-trek",
    relatedPosts: ["berber-village-guesthouse-atlas-trek", "high-atlas-village-trek-cost", "gite-panorama-imlil-base-camp-toubkal", "what-to-pack-high-atlas-trek-morocco"],
    brief: [
      "The Azzaden is the valley immediately west of the Imlil–Toubkal corridor, and the difference in foot traffic is the whole point. Day one drives 1.5 hours from Marrakech to Imlil, then climbs about 700 m over the Tizi Mzik pass at 2,489 m — with the Toubkal massif opening up behind you — and drops through juniper forest to the village of Tizi Oussem at 1,850 m. Five to six hours walking. Day two crosses the Tizi Oudid and descends to Aguersioual, roughly 12 km and five hours, then the drive back.",
      "It is graded moderate, and that grade does real work here. There is no summit, no scree, and nothing above 2,700 m, so the altitude never becomes the problem it is on Toubkal. What you need is the ability to walk five to six hours on mountain paths two days running. People who hike regularly at home find this comfortable; people who do not find it a genuine but manageable effort.",
      "The night is in a family-run guesthouse in Tizi Oussem rather than a refuge or a tent. That matters more than it sounds — a refuge is a dormitory full of people doing the same summit, while a village guesthouse is somebody's home, with dinner cooked by the family and a valley that goes quiet after dark. It is the part of this trek people write to us about afterwards.",
      "Per person: €318 solo, €194 for two, €175 for three, €166 for four, €157 for five and €149 at six. That covers the licensed mountain guide, the guesthouse night, all meals on the trek, a mule for the group's luggage and return transfer from Marrakech. You carry a day pack only. Travel insurance is recommended rather than mandatory on this one, personal trekking kit is yours, and tips for the guide and muleteer are separate.",
      "If you are choosing between this and a Toubkal trek, the question is what you want from the mountains. Toubkal is a summit and an altitude day. The Azzaden is villages, terraced fields and walnut groves, walked at a pace that leaves you able to look around. Private group of 2–12, so the pace is yours.",
    ],
    title: "Azzaden Valley from Marrakech — 2-Day Atlas Mountains Trek",
    category: "trekking",
    origin: "marrakech",
    difficulty: "moderate",
    duration: "2 days / 1 night",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 0,
    rating: 4.9,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // trekking. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 318 },
      { minPeople: 2, price: 194 },
      { minPeople: 3, price: 175 },
      { minPeople: 4, price: 166 },
      { minPeople: 5, price: 157 },
      { minPeople: 6, price: 149 },
    ],
    price: 318,
    depositAmount: 64,
    heroImage: "/gallery/ifni-cattle-stream-azib.jpg",
    gallery: [
      "/gallery/trek-camp-golden-hour-valley.jpg",
      "/gallery/ifni-loaded-mule-high-scree.jpg",
      "/gallery/toubkal-berber-guide-snow-trail.jpg",
      "/gallery/atlas-mule-train-green-trail.jpg",
      "/gallery/atlas-terraced-fields-sunrise.jpg",
    ],
    shortDescription:
      "A two-day crossing into the quiet Azzaden Valley over the Tizi Mzik pass, sleeping in a Berber village guesthouse away from the Toubkal crowds.",
    description:
      "The Azzaden is the valley next door to the busy Imlil–Toubkal corridor, and it stays far quieter for it. Over two days you cross the Tizi Mzik pass (2,489 m) with the whole Toubkal massif opening up behind you, drop through juniper forest into the string of villages along the Azzaden river, and spend a night in a family-run guesthouse in Tizi Oussem. The second day traverses the Tizi Oudid pass and descends through terraced hamlets to Aguersioual. No technical ground, no altitude extremes — just a proper taste of Berber mountain life in two days from Marrakech.",
    highlights: [
      "Cross the Tizi Mzik pass (2,489 m) with panoramic High Atlas views",
      "Overnight in a family-run Berber guesthouse in Tizi Oussem village",
      "Walk the quiet Azzaden Valley — juniper forest, terraced fields, walnut groves",
      "A genuine village-to-village traverse, well away from the Toubkal crowds",
    ],
    includes: [
      "Professional licensed mountain guide",
      "1 night Berber guesthouse accommodation",
      "All meals during the trek",
      "Mule to carry group luggage",
      "Round-trip transfer from Marrakech",
    ],
    excludes: [
      "Travel insurance (recommended)",
      "Personal trekking equipment",
      "Tips for guide and muleteer",
    ],
    itinerary: [
      {
        day: 1,
        meals: "L,D",
        stay: "Village gîte",
        walking: "5–6 h",
        driving: "1.5 h",
        ascent: "+700 m",
        stop: { name: "Tizi Oussem", lat: 31.11855, lng: -7.9736 },
        title: "Marrakech → Imlil → Tizi Mzik → Tizi Oussem (1,850 m)",
        description:
          "Morning transfer from Marrakech to Imlil (1h30). Trek up to the Tizi Mzik pass (2,489 m) for lunch with views back over the Imlil valley and the Toubkal peaks, then descend through juniper forest into the Azzaden Valley to the village of Tizi Oussem. Around 6 hours walking. Dinner and overnight in a Berber guesthouse.",
      },
      {
        day: 2,
        meals: "B,L",
        walking: "5 h",
        driving: "1.5 h",
        distance: "≈12 km",
        stop: { name: "Aguersioual", lat: 31.16052, lng: -7.92475 },
        title: "Tizi Oussem → Tizi Oudid → Aguersioual → Marrakech",
        description:
          "Descend to Id Issa, then climb to the Tizi Oudid pass and traverse through a string of Berber hamlets and terraced farmland down to Aguersioual. Around 5 hours walking. Transfer back to Marrakech, arriving late afternoon.",
      },
    ],
    meetingPoint: { lat: 31.1369, lng: -7.9169, name: "Imlil Village, Atlas Mountains" },
    seoTitle: "2-Day Azzaden Valley Trek from Marrakech",
    seoDescription: "2-day Azzaden Valley trek from Marrakech: cross the Tizi Mzik pass, sleep in a Berber village guesthouse, walk the quiet High Atlas. From €149 pp for 6+.",
    faq: [
      { q: "How fit do I need to be for the Azzaden trek?", a: "It is graded moderate: two days with roughly 5–6 hours of walking each, crossing passes up to 2,489 m. There is no technical climbing, but you should be comfortable on uphill and downhill trails for several hours. It suits reasonably active walkers rather than complete beginners." },
      { q: "How is this different from the Toubkal treks?", a: "The Azzaden is the valley beside the main Imlil–Toubkal route, so it sees far fewer trekkers. You get the same Berber villages, passes and mountain scenery, but no summit push and no high-altitude refuge night — a gentler, quieter alternative." },
      { q: "Where do we sleep?", a: "One night in a family-run Berber guesthouse in Tizi Oussem village — a real home rather than a hotel, with dinner and breakfast included. Rooms are simple, each with its own private bathroom." },
      { q: "Do I carry my own luggage?", a: "No. A mule carries the group's main luggage between Imlil and the village, so you walk with just a daypack for water, layers and a camera." },
    ],
    featured: false,
  },
  {
    id: "37",
    slug: "atlas-mountains-3day-trek",
    relatedPosts: ["berber-village-guesthouse-atlas-trek", "high-atlas-village-trek-cost", "best-multi-day-treks-morocco", "who-are-the-berbers"],
    brief: [
      "Three days of walking valley to valley, with no summit anywhere in the plan, on a loop that starts and ends in Imlil. On day one you climb through Tamatert to the Tizi n'Tamatert pass (about 2,300 m) and drop into the Imenane valley to the village of Tamguist (4–5 hours). Day two follows the Imenane past Ikkiss, crosses the Tizi n'Aguersioual (about 2,050 m) and comes down through Aguersioual to Matate (5–6 hours). Day three is the long one: over the Tizi n'Oudite (about 2,220 m) into the Azzaden valley, then up again to the Tizi Mzik (about 2,490 m) and down to Imlil (6–7 hours), before the drive back to Marrakech. Each night is a different village guesthouse, so you are moving through inhabited country rather than returning to a base.",
      "The absence of a summit is the design, not a compromise. The high point is the Tizi Mzik, about 2,490 m, crossed on the last day, and both nights are spent in villages at about 1,800 to 2,100 m, so there is no altitude night, no scree and no pre-dawn push. What is left is steady walking with the time and energy to notice where you are — the terraced fields, the walnut groves, the shepherds, the change from one valley's character to the next. The last day is the longest, with about 1,000 m of climbing over two passes, so come with some walking in your legs.",
      "That makes it a strong first multi-day trek. People who walk occasionally at home manage three consecutive days here without the trip becoming an endurance exercise, and because the guesthouses are in villages rather than on a trekking circuit, the evenings are quiet and local rather than shared with forty other walkers doing the same summit.",
      "Per person: €416 solo, €235 for two, €206 for three, €192 for four, €181 for five and €169 at six. Included are the licensed mountain guide, both guesthouse nights, every meal on the trek, a mule carrying the group's luggage and return transfer from Marrakech. You walk with a day pack. Travel insurance is recommended, personal trekking kit is yours, and tips for the guide and muleteer are separate.",
      "Worth saying plainly: if standing on Toubkal is the goal, this is not that trek and will not substitute for it. If the goal is the High Atlas itself — the villages, the passes, three days of walking without a clock — this covers more ground and more variety than any summit route does. Private group of 2–12.",
    ],
    title: "High Atlas Villages from Marrakech — 3-Day Trek",
    category: "trekking",
    origin: "marrakech",
    difficulty: "moderate",
    duration: "3 days / 2 nights",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 0,
    rating: 4.9,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // trekking. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 416 },
      { minPeople: 2, price: 235 },
      { minPeople: 3, price: 206 },
      { minPeople: 4, price: 192 },
      { minPeople: 5, price: 181 },
      { minPeople: 6, price: 169 },
    ],
    price: 416,
    depositAmount: 83,
    heroImage: "/gallery/ancient-juniper-trek-rest-stop.jpg",
    gallery: [
      "/gallery/ifni-cattle-stream-azib.jpg",
      "/gallery/guided-group-stream-crossing.jpg",
      "/gallery/ifni-loaded-mule-high-scree.jpg",
          "/gallery/toubkal-trail-turquoise-pool-waterfall.jpg",
      "/gallery/imlil-village-green-valley.jpg",
],
    shortDescription:
      "Three days on a loop from Imlil through the Imenane and Azzaden valleys over Berber passes, sleeping in village guesthouses in Tamguist and Matate — the classic High Atlas village circuit.",
    description:
      "This is the High Atlas without the summit fixation: three days walking valley to valley through the heart of Berber country, on a loop that starts and finishes in Imlil. You cross east into the Imenane valley, come back over the ridge to Matate, then loop through the Azzaden valley on the last day, sleeping each night in a different village guesthouse. The walking is steady rather than severe — passes between about 2,050 and 2,490 m, the highest being the Tizi Mzik on day three, but no scree slogs and no high-altitude nights — and the point is the villages, the terraced fields, the walnut groves and the changing valleys rather than a single high point. A strong three-day introduction to trekking in Morocco.",
    highlights: [
      "Link three Atlas valleys — Imlil, Imenane and Azzaden — on a loop from Imlil",
      "Cross several Berber passes with High Atlas panoramas",
      "Two nights in different village guesthouses, hosted by local families",
      "Steady moderate walking with no summit push or high-altitude nights",
    ],
    includes: [
      "Professional licensed mountain guide",
      "2 nights Berber guesthouse accommodation",
      "All meals during the trek",
      "Mule to carry group luggage",
      "Round-trip transfer from Marrakech",
    ],
    excludes: [
      "Travel insurance (recommended)",
      "Personal trekking equipment",
      "Tips for guide and muleteer",
    ],
    itinerary: [
      {
        day: 1,
        meals: "L,D",
        stay: "Village gîte",
        walking: "4–5 h",
        driving: "1.5 h",
        ascent: "+600 m",
        stop: { name: "Tamguist", lat: 31.1558, lng: -7.8666 },
        title: "Marrakech → Imlil → Tamguist (Imenane valley)",
        description:
          "Transfer from Marrakech to Imlil (1h30). Walk up through the village of Tamatert to the Tizi n'Tamatert pass (about 2,300 m), with the Imenane valley opening below, then on to Tamguist (about 2,130 m). Around 4–5 hours walking. Dinner and overnight in a village guesthouse.",
      },
      {
        day: 2,
        meals: "B,L,D",
        stay: "Village gîte",
        walking: "5–6 h",
        stop: { name: "Matate", lat: 31.1573, lng: -7.9437 },
        title: "Tamguist → Ikkiss → Tizi n'Aguersioual → Matate",
        description:
          "Along the Imenane valley past Ikkiss, then up to the Tizi n'Aguersioual (about 2,050 m) and down through the terraces and walnut groves of Aguersioual to Matate (about 1,800 m), back on the Imlil side of the ridge. Around 5–6 hours walking. Dinner and overnight in a village guesthouse.",
      },
      {
        day: 3,
        meals: "B,L",
        walking: "6–7 h",
        ascent: "+1,000 m",
        driving: "1.5 h",
        stop: { name: "Tizi Mzik", lat: 31.1237, lng: -7.9511 },
        title: "Matate → Tizi n'Oudite → Azzaden → Tizi Mzik → Imlil → Marrakech",
        description:
          "The longest day. Climb to the Tizi n'Oudite (about 2,220 m) and drop into the Azzaden valley near Tizi Oussem, then climb again to the Tizi Mzik (about 2,490 m), with the whole Imlil valley below, and descend to Imlil. Around 6–7 hours walking, with about 1,000 m of climbing. Transfer back to Marrakech (1h30), arriving in the early evening.",
      },
    ],
    meetingPoint: { lat: 31.1369, lng: -7.9169, name: "Imlil Village, Atlas Mountains" },
    seoTitle: "3-Day Atlas Mountains Trek from Marrakech",
    seoDescription: "3-day High Atlas village trek from Marrakech: a loop from Imlil through the Imenane and Azzaden valleys, Berber guesthouses, no summit. From €169 pp for 6+.",
    faq: [
      { q: "Is this trek suitable as a first multi-day hike?", a: "Yes — it is graded moderate and designed as a solid introduction to trekking in Morocco. There is no summit or technical ground; the days are 4 to 7 hours over passes up to about 2,490 m (the Tizi Mzik, on day three), and the last day is the longest, with about 1,000 m of climbing. In winter the passes can hold snow, so your guide checks conditions before crossing them. If you walk regularly you will be fine." },
      { q: "What is the accommodation like?", a: "Two nights in village guesthouses, each hosted by a local family, with all meals included. These are simple homes — mattresses on floor platforms or basic beds, each room with its own private bathroom — rather than hotels, which is the point of the trek." },
      { q: "Why is there no summit on this trek?", a: "It is built around the valleys and villages rather than a peak. That keeps the altitude moderate and the days steady, so it works for walkers who want real High Atlas trekking without the demands of a Toubkal summit attempt." },
      { q: "Do mules carry the luggage?", a: "Yes. A mule carries the group's main luggage between guesthouses, so you walk with a daypack. Personal trekking gear is your own to bring." },
    ],
    featured: false,
  },
  {
    id: "38",
    slug: "family-atlas-4day-trek",
    relatedPosts: ["berber-village-guesthouse-atlas-trek", "morocco-with-kids-family-guide", "what-to-pack-high-atlas-trek-morocco", "atlas-mountains-trek-with-kids"],
    brief: [
      "Trekking with children works when the days are short and there is something to look at, and this itinerary is built to that rule rather than adapted to it afterwards. Day one is a 1.5-hour drive to Imlil and a 2–3 hour walk to the first village. Day two is 4 hours around valley waterfalls. Day three crosses to the Ourika side in 4–5 hours. Day four is a 3-hour descent and the drive back. Half-days, not route marches.",
      "The ground is deliberately easy — lower Imlil and Ourika, river crossings, walnut groves and waterfalls instead of high passes. Mules carry all the luggage, and they can carry a tired child too, which is the detail that turns a difficult afternoon into a non-event. Nobody is carrying a pack and nobody is being hurried.",
      "Nights are village guesthouses with Berber families over three nights, with all meals included. Bread baking and mint tea are part of the evenings rather than a staged demonstration, and for most families that turns out to be what the children remember rather than the walking.",
      "This trip has a three-person minimum, so the ladder opens there: €276 per person for three, €257 for four, €241 for five and €225 at six, up to a group of fourteen. Included are a licensed mountain guide experienced with families, all three guesthouse nights, every meal, the mules, and return transfer from Marrakech. Travel insurance is recommended, personal hiking gear is yours, and tips for the guide and muleteers are separate.",
      "On ages: the constraint is walking a few hours on uneven ground, not distance or altitude, so school-age children generally do well and younger ones manage with the mules on hand. If you want a firm answer for your family, tell us the ages when you enquire and we will say plainly whether it works rather than sell you the trip.",
    ],
    title: "Family High Atlas from Marrakech — 4-Day Gentle Trek",
    category: "trekking",
    origin: "marrakech",
    difficulty: "easy",
    duration: "4 days / 3 nights",
    groupSize: "3–14 people",
    tourType: "private",
    reviewCount: 0,
    rating: 4.9,
    // Sold to families: three is the smallest booking.
    minPeople: 3,
    // Ladder scaled from the confirmed price, read as the two-person rate.
    // Curve measured from the tours with operator-confirmed ladders:
    // trekking. Solo carries the whole guide/vehicle, so it sits ~1.8x above.
    groupPricing: [
      { minPeople: 1, price: 554 },
      { minPeople: 2, price: 313 },
      { minPeople: 3, price: 276 },
      { minPeople: 4, price: 257 },
      { minPeople: 5, price: 241 },
      { minPeople: 6, price: 225 },
    ],
    price: 554,
    depositAmount: 111,
    heroImage: "/gallery/ifni-cattle-stream-azib.jpg",
    gallery: [
      "/gallery/ifni-mule-approach-toubkal-behind.jpg",
      "/gallery/imlil-mule-trail-toubkal-behind.jpg",
      "/gallery/toubkal-berber-guide-snow-trail.jpg",
          "/gallery/toubkal-trail-waterfall-gorge.jpg",
      "/gallery/imlil-berber-village-kittens.jpg",
],
    shortDescription:
      "A four-day High Atlas trek paced for families: short walking days, gentle valleys, village guesthouses, and plenty of time with Berber families along the way.",
    description:
      "Trekking with children in the Atlas works when the days are short, the ground is easy, and there is something to see rather than just kilometres to cover — which is exactly how this trip is built. Four days move at a family pace through the lower Imlil and Ourika valleys: river crossings, walnut groves, waterfalls, bread baking in a village home, and half-days short enough to leave time for kids to actually be kids. Mules carry everything and can carry tired younger children too. No high passes, no long slogs — a real mountain adventure that a family with school-age children can do together.",
    highlights: [
      "Short, gentle walking days built around a family pace (2–5 hours)",
      "Village guesthouse nights with Berber families — bread baking, mint tea",
      "Waterfalls, river pools and walnut groves rather than high passes",
      "Mules carry all luggage and can carry tired younger children",
    ],
    includes: [
      "Professional licensed mountain guide experienced with families",
      "3 nights Berber guesthouse accommodation",
      "All meals during the trek",
      "Mules to carry luggage (and tired children)",
      "Round-trip transfer from Marrakech",
    ],
    excludes: [
      "Travel insurance (recommended)",
      "Personal hiking gear",
      "Tips for guide and muleteers",
    ],
    itinerary: [
      {
        day: 1,
        meals: "L,D",
        stay: "Guesthouse",
        walking: "2–3 h",
        driving: "1.5 h",
        stop: { name: "Imlil", lat: 31.1369, lng: -7.9169 },
        title: "Marrakech → Imlil → first village (short walk)",
        description:
          "Transfer from Marrakech to Imlil (1h30). An easy afternoon walk through terraced fields and walnut groves to the first village guesthouse — short enough to settle in without tiring young legs. Around 2–3 hours. Dinner with the host family.",
      },
      {
        day: 2,
        meals: "B,L,D",
        stay: "Village gîte",
        walking: "4 h",
        stop: { name: "Imlil", lat: 31.1369, lng: -7.9169 },
        title: "Valley walk & waterfalls",
        description:
          "A gentle day following the river up the valley to waterfalls and natural pools, with plenty of stops. Around 4 hours at a relaxed pace. Overnight in a village guesthouse, with time in the afternoon for the kids to explore or help bake bread.",
      },
      {
        day: 3,
        meals: "B,L,D",
        stay: "Village gîte",
        walking: "4–5 h",
        stop: { name: "Tacheddirt", lat: 31.15589, lng: -7.84377 },
        title: "Cross to the Ourika side",
        description:
          "An easy crossing over a low grazing pass into the greener Ourika valley, with mules on hand for anyone who tires. Around 4–5 hours. Overnight in a village guesthouse.",
      },
      {
        day: 4,
        meals: "B,L",
        walking: "3 h",
        driving: "1 h",
        stop: { name: "Ourika Valley", lat: 31.18315, lng: -7.78111 },
        title: "Ourika Valley → Marrakech",
        description:
          "A short final descent through the Ourika valley to the roadhead, with a last riverside stop. Around 3 hours. Transfer back to Marrakech, arriving early afternoon.",
      },
    ],
    meetingPoint: { lat: 31.1369, lng: -7.9169, name: "Imlil Village, Atlas Mountains" },
    seoTitle: "Family 4-Day Atlas Mountains Trek",
    seoDescription: "4-day family-friendly High Atlas trek from Marrakech: short walking days, waterfalls, Berber village guesthouses, mules for kids. From €225 pp for 6+.",
    faq: [
      { q: "What age children is this trek suitable for?", a: "It works well for school-age children roughly 6 and up who are used to walking and playing outdoors. Days are short (2–5 hours) at an easy grade, and mules are on hand to carry younger children who tire. For toddlers it is not ideal — the walking, while gentle, is still on mountain trails." },
      { q: "What if a child gets tired mid-walk?", a: "The mules that carry the luggage can also carry a tired younger child, and the guide sets the pace around the group rather than a schedule. Short days and frequent stops are built in precisely so that no one is pushed." },
      { q: "Where do we stay?", a: "Three nights in Berber village guesthouses hosted by local families, with all meals included. Families often eat together with the hosts, and there is usually bread baking or animals around that children enjoy. Each room has its own private bathroom." },
      { q: "Is it safe for families?", a: "Yes. The routes stay on easy valley trails with no exposure or high passes, the guide is experienced with families, and there is no altitude concern below about 2,200 m. Standard sensible precautions — sun, water, sturdy shoes — are all that is needed." },
    ],
    featured: false,
  },
  {
    id: "39",
    slug: "family-desert-4day-marrakech",
    relatedPosts: ["family-desert-tour-morocco-cost", "marrakech-to-merzouga-route-guide", "sahara-desert-morocco-what-to-expect", "what-to-pack-desert-tour-morocco", "stairway-to-heaven-land-art-erfoud", "agafay-vs-merzouga-vs-zagora", "morocco-desert-camp-what-its-really-like", "morocco-desert-in-winter-guide"],
    brief: [
      "This is the standard Marrakech–Erg Chebbi circuit with the driving restructured so it works with children. The route is the same one everyone runs: over the Atlas to Aït Ben Haddou and the Dades on day one, through the Dades and Todra gorges to the dunes on day two, back via Ouarzazate on days three and four. What changes is the shape of the days — roughly 5 hours driving on day one, then 4, 4 and 4, broken into shorter stages with proper stops rather than two long hauls.",
      "The single most useful thing to know is that the desert is genuinely far from Marrakech. Erg Chebbi is around 560 km each way and no itinerary can shorten that. Four days is what makes it comfortable: three nights, three different beds, and a dune night that is not bracketed by two eight-hour drives. The 2-day versions of this trip do the same distance in half the time, which is exactly the thing that makes children miserable.",
      "Nights are a hotel in the Dades with dinner and breakfast, the family desert camp at Erg Chebbi with dinner and breakfast, and a hotel in Ouarzazate with breakfast. The camp is set up for families rather than run as a spartan bivouac — a sunset camel ride, sandboarding on the dunes, and space for children to be children. Aït Ben Haddou on the way out is the Game of Thrones and Gladiator kasbah, which tends to land well with older kids.",
      "The ladder starts at two people because this trip is not sold solo: €526 each for two, €399 for three, €346 for four, €314 for five, €270 for six, €252 for seven, €245 at ten and €229 at fourteen. Included are the air-conditioned vehicle throughout, a bilingual English/French driver-guide, all three nights as described, the sunset camel ride and all transfers and access fees.",
      "Lunches are not included — budget roughly €12–15 a meal — and the Atlas Film Studios ticket is optional at about €7. Travel insurance and tips are separate. Group size is 2–12 and the trip is private, which on a family holiday mostly means you can stop when someone needs to stop.",
    ],
    title: "Family Desert Adventure — 4-Day Marrakech to Sahara",
    category: "desert",
    origin: "marrakech",
    difficulty: "easy",
    duration: "4 days / 3 nights",
    groupSize: "2–12 people",
    tourType: "private",
    reviewCount: 0,
    rating: 4.9,
    // Benchmarked 10% under their 4-day Marrakech to Merzouga — same length, same route
    // (published table, verified Aug 2026).
    price: 526,
    // Family tour, sold as a private vehicle: two travellers is the
    // smallest bookable party. Without this the headline price would be a
    // solo rate nobody can actually book -- see group-pricing.test.ts.
    minPeople: 2,
    depositAmount: 105,
    groupPricing: [
        { minPeople: 2, price: 526 },
        { minPeople: 3, price: 399 },
        { minPeople: 4, price: 346 },
        { minPeople: 5, price: 314 },
        { minPeople: 6, price: 270 },
        { minPeople: 7, price: 252 },
        { minPeople: 10, price: 245 },
        { minPeople: 14, price: 229 },
      ],
    heroImage: "/gallery/sahara-camel-caravan-family-dunes.jpg",
    gallery: [
      "/gallery/blog-merzouga-vs-zagora-which-desert-tour.jpg",
      "/gallery/family-desert-camp-campfire-dusk.jpg",
      "/gallery/family-desert-camel-caravan-dunes.jpg",
    ],
    shortDescription:
      "A four-day Marrakech-to-Sahara circuit paced for families: a comfortable vehicle, a kasbah film set, a night on the dunes, camel rides, and short easy stops.",
    description:
      "The classic Marrakech desert circuit, adapted so it works with children. The distances are the same — over the Atlas to Aït Ben Haddou, through the gorge country to the Erg Chebbi dunes and back — but the driving is broken into shorter, comfortable stages with proper stops, hotel nights with pools, and a desert camp built for families rather than a spartan bivouac. Kids get camel rides, a Game-of-Thrones film set to explore, sandboarding on the dunes, and a night under a sky full of stars. Everything moves in an air-conditioned vehicle, so there is no walking demand — just a big, memorable adventure the whole family can share.",
    highlights: [
      "A full night on the Erg Chebbi dunes in a family-friendly desert camp",
      "Camel rides and sandboarding on the dunes for the kids",
      "Explore the Aït Ben Haddou kasbah — a Game of Thrones and Gladiator film set",
      "Comfortable air-conditioned vehicle with short, broken-up driving stages",
    ],
    includes: [
      "Air-conditioned minibus/4x4 transport throughout",
      "Professional bilingual driver-guide (English/French)",
      "1 night hotel in Dades Valley (dinner + breakfast)",
      "1 night family desert camp at Erg Chebbi (dinner + breakfast)",
      "1 night hotel in Ouarzazate (breakfast)",
      "Sunset camel ride at Erg Chebbi",
      "All transfers and access fees",
    ],
    excludes: [
      "Lunches (recommended budget: €12–15 per meal)",
      "Atlas Film Studios entry ticket (optional, ~€7)",
      "Personal travel insurance",
      "Tips",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        stay: "Hotel",
        driving: "≈5 h",
        distance: "≈300 km",
        stop: { name: "Dades Valley", lat: 31.3739, lng: -5.9956 },
        title: "Marrakech → Aït Ben Haddou → Dades Valley",
        description:
          "Cross the Tizi n'Tichka pass over the High Atlas with photo stops, then explore the earthen kasbah of Aït Ben Haddou — a favourite with kids who recognise it from films. Continue to a hotel in the Dades Valley for the night, with a pool to cool off in. Dinner and overnight.",
      },
      {
        day: 2,
        meals: "B,D",
        stay: "Desert camp",
        driving: "≈4 h",
        distance: "≈240 km",
        stop: { name: "Erg Chebbi, Merzouga", lat: 31.138236, lng: -3.970775 },
        title: "Dades Gorge → Todra Gorge → Erg Chebbi desert camp",
        description:
          "A gentle morning walk in the dramatic Todra Gorge (flat and easy), then on to Merzouga. Arrive at the dunes for a sunset camel ride into a family desert camp. Dinner around the fire and stargazing. Overnight at the camp.",
      },
      {
        day: 3,
        meals: "B,D",
        stay: "Hotel",
        driving: "≈4 h",
        distance: "≈240 km",
        stop: { name: "Ouarzazate", lat: 30.917, lng: -6.917 },
        title: "Sunrise dunes → Ouarzazate",
        description:
          "Sunrise over the dunes and time for sandboarding before breakfast. Drive back west along the Road of a Thousand Kasbahs, with stops, to Ouarzazate. Overnight in a comfortable hotel.",
      },
      {
        day: 4,
        meals: "B",
        driving: "≈4 h",
        distance: "≈200 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Ouarzazate → Marrakech",
        description:
          "Optional visit to the Atlas Film Studios, then the drive back over the Atlas to Marrakech, arriving in the late afternoon.",
      },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    seoTitle: "Family 4-Day Morocco Desert Tour",
    seoDescription: "4-day family desert tour from Marrakech to the Erg Chebbi dunes: camel rides, sandboarding, a kasbah film set and a family desert camp. From €270 pp for 6+.",
    faq: [
      { q: "Is this desert tour suitable for young children?", a: "Yes. There is no walking demand — everything moves in an air-conditioned vehicle, and the stops (kasbah, gorge, dunes) are short and easy. The driving is real, though, so it suits children who travel reasonably well in a car; the stages are deliberately broken up with frequent stops to help." },
      { q: "What makes the desert camp family-friendly?", a: "The camp used on this trip has proper beds, private or shared bathroom tents, and dinner served together rather than a bare bivouac. The camel rides are short and led on foot, and there is space around the fire for children in the evening." },
      { q: "How long is each day in the car?", a: "The longest driving days are the first and the last, crossing the Atlas — several hours each, but broken by the kasbah, gorges and photo stops rather than done in one push. The middle days are shorter, with more time actually in the desert." },
      { q: "What isn't included?", a: "Lunches (budget roughly €12–15 per meal), the optional Atlas Film Studios ticket (~€7), personal travel insurance, and tips. Everything else — transport, three nights' accommodation with the meals listed, camel rides and access fees — is covered." },
      { q: "What ages does this work for?", a: "It is graded easy and families book it across a wide age range. The camel ride is short and optional, and the walking is minimal. The limiting factor is the driving — a child who struggles with several hours in a car will find day one long, which is exactly why this is the four-day version rather than the three." },
      { q: "Are there activities for children at the camp?", a: "The dunes themselves do most of the work — sandboarding and running up and down them occupies most children until dinner. Evenings are drumming and a fire rather than anything scheduled." },
      { q: "Can you cater for fussy eaters and dietary needs?", a: "Yes. Tagine and couscous are the staples, and plainer options are always available. Tell us about allergies or dietary requirements when you book so the camp knows before you arrive." },
      { q: "Are there family rooms, or do we split up?", a: "Tents and rooms are allocated to keep families together — you will not be separated across the camp. Tell us the ages and group make-up when booking and we will arrange it." },
      { q: "How do I book, and what if I need to cancel?", a: "Send an enquiry from this page or message us on WhatsApp; we confirm availability before you pay anything. A deposit of 20% of the tour price secures your dates, and the balance is paid on the first day in cash (euros, dirhams, US dollars or British pounds) or by a bank transfer that has reached us beforehand. We do not take cards. Cancellation is free up to 14 days before departure; after that the fee is 50% of the total, and a no-show is charged in full." },
    ],
    featured: false,
  },
  {
    id: "40",
    slug: "high-atlas-grand-traverse-15day",
    relatedPosts: ["high-atlas-grand-traverse-cost", "best-multi-day-treks-morocco", "what-to-pack-high-atlas-trek-morocco"],
    title: "High Atlas Grand Traverse — 15-Day M'Goun to Toubkal Trek from Marrakech",
    category: "trekking",
    origin: "marrakech",
    difficulty: "expert",
    duration: "15 days / 14 nights",
    groupSize: "2–10 people",
    tourType: "private",
    reviewCount: 0,
    rating: 4.9,
    // Real ladder, not the derived curve: a solo traveller pays for the whole
    // private guide and vehicle, so solo is far above the shallow premium
    // groupPriceTiers() would assume.
    // Sold from two travellers up - not offered solo.
    minPeople: 2,
    // Real ladder, not the derived curve.
    // EUR 2040 / 1680 / 1548 / 1476 / 1320 for 2/3/4/5/6+: raised 20% by the owner on
    // 2026-10-09 (was 1700 / 1400 / 1290 / 1230 / 1100).
    groupPricing: [
      { minPeople: 2, price: 2158 },
      { minPeople: 3, price: 1798 },
      { minPeople: 4, price: 1666 },
      { minPeople: 5, price: 1594 },
      { minPeople: 6, price: 1438 },
    ],
    price: 2158,
    depositAmount: 432,
    heroImage: "/gallery/trek-camp-high-valley-dawn.jpg",
    gallery: [
      "/gallery/toubkal-summit-panorama-high-atlas.jpg",
      "/gallery/ifni-mule-approach-toubkal-behind.jpg",
      "/gallery/ifni-loaded-mule-high-scree.jpg",
      "/gallery/ifni-cattle-stream-azib.jpg",
      "/gallery/toubkal-summit-ridge-climbers.jpg",
    ],
    shortDescription:
      "The full west-to-east crossing of the High Atlas on foot: from the Aït Bougmez 'Happy Valley' over M'Goun (4,068 m) to a summit of Toubkal (4,167 m), linking North Africa's two highest peaks in fifteen days.",
    description:
      "This is the great walk of the High Atlas — a genuine range traverse rather than a single-peak trip. Starting in the Aït Bougmez valley, the 'Happy Valley' of terraced fields and earthen villages, you cross the M'Goun massif and stand on its 4,068 m summit, then spend a week and a half moving west through gorges, high plateaus, shepherds' pastures and villages that see almost no outside visitors — including Magdaz, which UNESCO has called Morocco's most beautiful village. The traverse finishes in the Toubkal massif with a summit of Jbel Toubkal (4,167 m), the highest point in North Africa, before descending to Imlil. Fifteen days of remote, high, physically demanding trekking with full mule support — the most serious trip we run, and the finest.",
    highlights: [
      "Summit both of North Africa's highest peaks — M'Goun (4,068 m) and Toubkal (4,167 m)",
      "Begin in the Aït Bougmez 'Happy Valley', the classic western trailhead",
      "Pass through Magdaz — called Morocco's most beautiful village by UNESCO",
      "Cross remote high plateaus and gorges rarely seen by outside trekkers",
      "Full mule support and a mountain crew across the entire 15-day traverse",
    ],
    includes: [
      "Professional licensed high-altitude mountain guide",
      "14 nights accommodation (village gîtes, mountain refuges, and camping)",
      "All meals throughout the trek",
      "Cook and full mule team carrying gear, food, and camp",
      "Toubkal and M'Goun national park / access fees",
      "Round-trip transfer from Marrakech to the trailheads",
    ],
    excludes: [
      "Travel insurance with high-altitude cover (mandatory)",
      "Personal trekking equipment and sleeping bag",
      "Crampons and ice axe in winter conditions (rental available)",
      "Tips for guide, cook, and muleteers",
    ],
    itinerary: [
      { day: 1, title: "Marrakech → Aït Bougmez (1,800 m)", description: "Drive over the High Atlas via Aït M'hamed into the Aït Bougmez 'Happy Valley'. Settle in, meet the crew, and take a short acclimatisation walk among the terraced fields. Overnight in a village gîte.", stop: { name: "Aït Bougmez", lat: 31.644, lng: -6.447 }, meals: "L,D", stay: "Village gîte", walking: "1–2 h", driving: "5–6 h" },
      { day: 2, title: "Aït Bougmez → Tarkeddit plateau (2,900 m)", description: "Climb steadily out of the valley onto the approaches of the M'Goun massif, camping on the Tarkeddit plateau beneath the summit ridge. Around 6 hours walking.", stop: { name: "Tarkeddit", lat: 31.53153, lng: -6.51576 }, meals: "B,L,D", stay: "Wild camp", walking: "6 h", ascent: "+1,100 m" },
      { day: 3, title: "Summit M'Goun (4,068 m) → Oulilimt valley", description: "Pre-dawn start for the long ridge to the M'Goun summit, the second-highest in North Africa, then a long descent into the Oulilimt valley to camp. A big day, around 8–9 hours.", stop: { name: "Jbel Mgoun Summit", lat: 31.50909, lng: -6.44415 }, meals: "B,L,D", stay: "Wild camp", walking: "8–9 h", ascent: "+1,168 m / −1,150 m" },
      { day: 4, title: "Oulilimt → Tessaout gorges", description: "Follow the young Tessaout river down through a spectacular gorge system, with river crossings and dramatic rock walls. Around 6 hours. Camp by the river.", stop: { name: "Tessaout Gorge", lat: 31.47, lng: -6.32 }, meals: "B,L,D", stay: "Wild camp", walking: "6 h" },
      { day: 5, title: "Tessaout → Magdaz village (1,900 m)", description: "Continue down the Tessaout valley to Magdaz, the cluster of tall earthen houses UNESCO has called Morocco's most beautiful village. Around 5 hours. Overnight in a village gîte.", stop: { name: "Magdaz", lat: 31.47, lng: -6.26 }, meals: "B,L,D", stay: "Village gîte", walking: "5 h" },
      { day: 6, title: "Magdaz → Amezri → high pastures", description: "Leave the Tessaout, climbing westward over grazing country toward the next watershed. Around 6 hours. Camp in the high pastures among the shepherds' azibs.", stop: { name: "Oulilimt", lat: 31.5, lng: -6.36 }, meals: "B,L,D", stay: "Wild camp", walking: "6 h", ascent: "+900 m" },
      { day: 7, title: "Rest and acclimatisation day", description: "A slower day to recover mid-traverse — a short optional walk, laundry, and time with the crew before the higher country ahead. Overnight camp or village gîte.", meals: "B,L,D", stay: "Wild camp", walking: "2–3 h" },
      { day: 8, title: "Over the western passes", description: "A sustained day crossing a high pass (around 3,500 m) into a new valley system, moving steadily west across the range. Around 7 hours. Camp.", stop: { name: "Oulilimt", lat: 31.5, lng: -6.36 }, meals: "B,L,D", stay: "Wild camp", walking: "6–7 h", ascent: "+850 m" },
      { day: 9, title: "Remote valleys traverse", description: "A full day through valleys and hamlets that see almost no trekkers, following mule paths between villages. Around 6–7 hours. Overnight in a village gîte.", meals: "B,L,D", stay: "Wild camp", walking: "6 h" },
      { day: 10, title: "Approach the Toubkal massif", description: "Climb toward the eastern edge of the Toubkal massif, the scenery turning higher and more alpine. Around 6 hours. Camp.", stop: { name: "Azzaden Valley", lat: 31.12, lng: -7.97 }, meals: "B,L,D", stay: "Village gîte", walking: "6–7 h" },
      { day: 11, title: "Tacheddirt (2,300 m)", description: "Descend to Tacheddirt, the highest permanently inhabited village in the Toubkal region, and the gateway to the final summit approach. Around 5 hours. Overnight in a village gîte.", stop: { name: "Tacheddirt", lat: 31.15589, lng: -7.84377 }, meals: "B,L,D", stay: "Village gîte", walking: "5 h", ascent: "+560 m" },
      { day: 12, title: "Tacheddirt → Toubkal Refuge (3,207 m)", description: "Cross the Tizi n'Tacheddirt and traverse into the Mizane valley to the Toubkal Refuge. Around 6 hours. Afternoon acclimatisation walk above the refuge. Early night.", stop: { name: "Toubkal Refuge", lat: 31.063483, lng: -7.937584 }, meals: "B,L,D", stay: "Mountain refuge", walking: "6 h", ascent: "+900 m" },
      { day: 13, title: "Summit Toubkal (4,167 m) → Refuge", description: "Pre-dawn summit push up the South Cirque to the highest point in North Africa for sunrise, then descend back to the refuge. Around 7 hours round trip. Celebratory dinner.", stop: { name: "Jbel Toubkal Summit", lat: 31.060297, lng: -7.915258 }, meals: "B,L,D", stay: "Mountain refuge", walking: "7 h", ascent: "+960 m / −960 m" },
      { day: 14, title: "Refuge → Imlil (1,740 m)", description: "Descend the Mizane valley past the Sidi Chamharouch shrine to Imlil. Around 4 hours. A final night in an Imlil guesthouse to mark the end of the traverse.", stop: { name: "Imlil", lat: 31.1369, lng: -7.9169 }, meals: "B,L,D", stay: "Guesthouse", walking: "5 h" },
      { day: 15, title: "Imlil → Marrakech", description: "Transfer back to Marrakech, arriving late morning. Tour ends.", stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 }, meals: "B", driving: "1.5 h" },
    ],
    meetingPoint: { lat: 31.6558, lng: -6.4561, name: "Aït Bougmez / Aït M'hamed, M'Goun Trailhead" },
    seoTitle: "15-Day High Atlas Grand Traverse Trek",
    seoDescription:
      "The full 15-day High Atlas traverse from the Aït Bougmez valley over M'Goun (4,068 m) to a Toubkal (4,167 m) summit. From €1,438 pp for 6+.",
    faq: [
      { q: "How fit and experienced do I need to be for the Grand Traverse?", a: "This is graded expert — the most demanding trip we run. It is fifteen consecutive days of walking, several of them long (8–9 hours), with two 4,000 m summits and high passes. You should already have multi-day trekking experience, be comfortable at altitude, and be prepared for consecutive hard days in remote country. It is not a first big trek." },
      { q: "Which peaks does the traverse summit?", a: "Both of North Africa's highest: M'Goun (4,068 m) early in the route from the Aït Bougmez side, and Jbel Toubkal (4,167 m) near the end. Weather permitting, both summits are part of the standard itinerary rather than optional extras." },
      { q: "Where do we sleep over the fifteen days?", a: "A mix of village gîtes (simple family guesthouses), the Toubkal Refuge, and wild camping on the high plateaus where there are no villages. The crew carries and sets up the camp; you carry only a daypack. A sleeping bag is not provided." },
      { q: "What is the best season for this trek?", a: "Late spring (May–June) and autumn (September–October) are ideal: the high passes are clear of most snow and the temperatures are workable. In winter the traverse becomes a serious mountaineering undertaking requiring crampons and an ice axe, and some passes may be impassable." },
      { q: "How is the trek supported?", a: "Fully. A licensed high-altitude guide leads, a cook handles all meals, and a mule team carries the gear, food, and camp for the whole traverse. That support is what makes fifteen days in remote high country feasible — you walk with a daypack while the logistics are handled." },
    ],
    featured: true,
  },
  {
    id: "41",
    slug: "toubkal-summit-sahara-5day",
    relatedPosts: ["toubkal-sahara-5day-cost", "5-days-in-morocco-itinerary", "how-to-climb-toubkal-complete-guide", "altitude-sickness-toubkal-guide", "stairway-to-heaven-land-art-erfoud"],
    title: "Toubkal & Sahara from Marrakech — 5-Day Mountain-to-Desert Tour",
    category: "trekking",
    origin: "marrakech",
    difficulty: "challenging",
    duration: "5 days / 4 nights",
    groupSize: "1–10 people",
    tourType: "private",
    reviewCount: 0,
    rating: 4.9,
    // Benchmarked 10% under their 5-day Toubkal Trek & Sahara — same trip, same length
    // (published table, verified Aug 2026).
    price: 1199,
    // No priceMax: the group tiers below express the real spread. The old
    // 690-790 band was a seasonal range on a single per-person price and
    // would now sit BELOW the solo rate, inverting the displayed range.
    depositAmount: 240,
    groupPricing: [
      { minPeople: 1, price: 1199 }, // €1,140
      { minPeople: 2, price: 832 }, // €773
      { minPeople: 3, price: 604 }, // €545
      { minPeople: 4, price: 529 }, // €470
      { minPeople: 5, price: 508 }, // €449
      { minPeople: 6, price: 496 }, // €437
      { minPeople: 7, price: 486 }, // €427
      { minPeople: 10, price: 453 }, // €394
      { minPeople: 14, price: 431 }, // €372
    ],
    heroImage: "/gallery/toubkal-summit-clients-celebrate.jpg",
    gallery: [
      "/gallery/toubkal-summit-panorama-high-atlas.jpg",
      "/gallery/toubkal-predawn-summit-start-crampons.jpg",
      "/gallery/tours-desert-4day-marrakech.jpg",
      "/gallery/tours-sahara-2day-agadir.jpg",
      "/gallery/toubkal-summit-ridge-climbers.jpg",
          "/gallery/toubkal-national-park-peak-clouds.jpg",
      "/gallery/toubkal-trail-turquoise-pool-waterfall.jpg",
],
    shortDescription:
      "The two great Moroccan adventures in one trip: summit Jbel Toubkal (4,167 m), then cross the Atlas to sleep under the stars on the Erg Chebbi dunes.",
    description:
      "This is Morocco's two headline experiences combined into a single, well-paced week: the highest summit in North Africa and the great dunes of the Sahara, back to back. The first two days climb Jbel Toubkal (4,167 m) from the Berber trailhead village of Imlil, with a refuge night at 3,207 m and a sunrise summit. Then, rather than returning to a hotel and starting again, you cross the High Atlas by road to the desert — through Aït Ben Haddou and the gorge country — for two nights that finish on the Erg Chebbi dunes at Merzouga, with a camel trek and a night in a desert camp. Mountain and desert, summit and Sahara, in five connected days. Run privately for your group.",
    highlights: [
      "Summit Jbel Toubkal (4,167 m) — the highest peak in North Africa",
      "Sunrise from the roof of North Africa, then breakfast back at the refuge",
      "Cross the Tizi n'Tichka pass and the UNESCO kasbah of Aït Ben Haddou",
      "Camel trek into the Erg Chebbi dunes and a night in a Sahara desert camp",
      "Two of Morocco's biggest experiences in one private, connected itinerary",
    ],
    includes: [
      "Professional licensed mountain guide for the Toubkal trek",
      "Private bilingual driver-guide (English/French) for the desert leg",
      "1 night mountain refuge + 1 night Imlil guesthouse (trek)",
      "1 night hotel in Dades Valley + 1 night Erg Chebbi desert camp",
      "All meals during the trek; dinner + breakfast on desert-camp and Dades nights",
      "Mule porter on the trek; sunset and sunrise camel treks at Erg Chebbi",
      "Toubkal National Park fees, all transfers, and round-trip from Marrakech",
    ],
    excludes: [
      "Travel insurance (mandatory for the trek)",
      "Personal trekking equipment and sleeping bag",
      "Lunches on the desert days (budget €12–15 per meal)",
      "Crampons and ice axe if summiting in winter (rental available)",
      "Tips for guides, driver, cook, and muleteer",
    ],
    itinerary: [
      {
        day: 1,
        meals: "L,D",
        stay: "Mountain refuge",
        walking: "5 h",
        driving: "1.5 h",
        ascent: "+1,470 m",
        // Imlil is where the road ends and the walking starts — the pin the
        // customer recognises. Coordinate from Wikipedia (31°07′35″N 7°55′04″W).
        extraStops: [{ name: "Imlil", lat: 31.1369, lng: -7.9169 }],
        stop: { name: "Toubkal Refuge", lat: 31.063483, lng: -7.937584 },
        title: "Marrakech → Imlil → Toubkal Refuge (3,207 m)",
        description:
          "Morning transfer from Marrakech to Imlil (1,740 m), about 90 minutes, where you meet your mountain guide. Trek up the Mizane valley past the Sidi Chamharouch shrine to the Toubkal Refuge (3,207 m) — roughly 5 hours with a mule carrying the bags. Afternoon acclimatisation walk above the refuge, early dinner, and an early night before summit day.",
      },
      {
        day: 2,
        meals: "B,L,D",
        stay: "Guesthouse",
        walking: "6–7 h",
        ascent: "+960 m / −2,430 m",
        stop: { name: "Jbel Toubkal Summit", lat: 31.060297, lng: -7.915258 },
        title: "Summit Toubkal (4,167 m) → Imlil",
        description:
          "Pre-dawn start by head torch for the steep push up the South Cirque to the summit for sunrise, with the whole High Atlas — and the edge of the Sahara — below. Descend to the refuge for a proper breakfast, then continue down to Imlil. Night in an Imlil guesthouse to rest tired legs before the desert leg.",
      },
      {
        day: 3,
        meals: "D",
        stay: "Hotel",
        driving: "≈5 h",
        distance: "≈380 km",
        stop: { name: "Aït Ben Haddou", lat: 31.047, lng: -7.129 },
        title: "Imlil → Aït Ben Haddou → Dades Valley",
        description:
          "Meet your desert driver-guide and cross the High Atlas by the Tizi n'Tichka pass. Stop at the earthen kasbah of Aït Ben Haddou (a Game of Thrones and Gladiator location), then follow the Road of a Thousand Kasbahs to a hotel in the Dades Valley. Dinner and overnight.",
      },
      {
        day: 4,
        meals: "B,D",
        stay: "Desert camp",
        walking: "1–2 h",
        driving: "≈4 h",
        distance: "≈300 km",
        stop: { name: "Erg Chebbi, Merzouga", lat: 31.138236, lng: -3.970775 },
        title: "Dades → Todra Gorge → Erg Chebbi Desert Camp",
        description:
          "Morning walk in the dramatic Todra Gorge (400 m walls), then east across the desert to Merzouga. Arrive at the Erg Chebbi dunes for a sunset camel trek into a Berber desert camp. Dinner around the fire and stargazing under one of the darkest skies in Morocco. Overnight at the camp.",
      },
      {
        day: 5,
        meals: "B",
        driving: "≈8 h",
        distance: "≈560 km",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
        title: "Sunrise Dunes → Marrakech",
        description:
          "Optional sunrise camel ride over the dunes and breakfast at camp, then the drive back across the Atlas to Marrakech via Ouarzazate, arriving in the evening. Tour ends.",
      },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    seoTitle: "5-Day Toubkal Summit and Sahara Desert Tour",
    seoDescription:
      "Combine both of Morocco's headline adventures: summit Jbel Toubkal (4,167 m) then cross to the Erg Chebbi Sahara dunes. From €431 pp for 14+.",
    brief: [
      "This trip puts both of Morocco's big landmarks into five days from Marrakech: the summit of Jbel Toubkal, at 4,167 m the highest point in North Africa, and the Erg Chebbi dunes, which rise up to about 150 m above the desert floor near Merzouga. It runs as two halves with two teams. A licensed mountain guide takes you up and down Toubkal on days one and two; from day three a driver-guide and private vehicle take over for the crossing to the Sahara and the drive back to Marrakech.",
      "The trek is the hard half. Day one is the 67 km transfer to Imlil (1,740 m), then about 5 hours on foot and 1,470 m of ascent to the Toubkal Refuge at 3,207 m. Day two starts before dawn: 960 m up to the summit, then 2,430 m down to Imlil, 6 to 7 hours in all, and the descent is what most people feel the next day. After that it is driving and short walks: about 380 km and 5 hours on day three, over the Tizi n'Tichka pass (2,260 m) and past Aït Ben Haddou to the Dades Valley; about 300 km and 4 hours on day four, through the Todra Gorge to Merzouga for the sunset camel ride; and about 560 km and 8 hours back to Marrakech on day five.",
      "The same five days span two climates. Averaged over 2016 to 2025, the summit's night-time low is about −12 °C in January, −6 °C in April, 6 °C in July and −3 °C in October, and you are up there around dawn. Two days later you are at Erg Chebbi, about 700 m above sea level, where afternoons average about 18 °C in January, 29 °C in April and October and 42 °C in July. Pack for both ends: gloves, a hat and a warm layer for the summit morning, sun protection for the desert, and the warm layer again for the evening at camp. These are modelled averages from ERA5 weather data; no weather station stands on the summit or in the dunes.",
      "Because the tour is private, the price is per person and set by the size of your group: €1,199 for one traveller, €832 each for two, €604 for three, €529 for four, €508 for five, €496 for six, €486 each for seven to nine, €453 for ten to thirteen and €431 from fourteen. Pick-up and drop-off are at your hotel or riad in Marrakech.",
    ],
    faq: [
      { q: "How fit do I need to be for the Toubkal and Sahara combo?", a: "The trek half is graded challenging: two mountain days with a pre-dawn summit push at 4,167 m, so you need to be a fit, regular walker comfortable at altitude. The desert half is easy and vehicle-based, so it acts as a rest after the summit. If you can manage a hard two-day mountain trek, the rest of the trip is comfortable." },
      { q: "Why do Toubkal first and the desert second?", a: "The summit is the physically demanding part, so it goes first while you are fresh, and the desert days — mostly driving with short walks and camel rides — become a natural wind-down afterwards. It also means the toughest weather variable (the summit) is dealt with early in the trip." },
      { q: "Where do we sleep across the five days?", a: "One night in the Toubkal Refuge (a shared mountain hut at 3,207 m), one night in an Imlil village guesthouse, one night in a Dades Valley hotel, and one night in a Berber desert camp on the Erg Chebbi dunes. A sleeping bag liner is worth bringing for the refuge and camp." },
      { q: "Is this a private tour?", a: "Yes. It runs privately for your party of 2–10, with a licensed mountain guide for the trek and a dedicated driver-guide and vehicle for the desert leg. You are not joined to other groups." },
      { q: "Can the 5-day combo run in winter?", a: "Yes, but the Toubkal summit becomes a snow climb from roughly November to April, needing crampons and an ice axe (rental available) and a bit more mountain experience. The desert leg runs year-round; winter desert nights are cold, so pack warm layers." },
    ],
    featured: true,
  },
  {
    id: "42",
    slug: "chegaga-camel-trek-8day",
    relatedPosts: ["morocco-camel-trek-sahara-guide", "erg-chebbi-vs-erg-chegaga", "sahara-desert-facts", "erg-chegaga-tour-cost", "morocco-desert-camp-what-its-really-like"],
    title: "Draa Valley to M'hamid — 8-Day Chegaga Camel Trek",
    category: "desert",
    origin: "marrakech",
    difficulty: "moderate",
    duration: "8 days / 7 nights",
    groupSize: "1–16 people",
    tourType: "private",
    groupPricing: [
      { minPeople: 1, price: 2700 },
      { minPeople: 2, price: 1352 },
      { minPeople: 3, price: 1056 },
      { minPeople: 4, price: 909 },
      { minPeople: 5, price: 765 },
    ],
    reviewCount: 18,
    rating: 5.0,
    price: 2700,
    depositAmount: 540,
    heroImage: "/gallery/desert-group-rest-acacia-hamada.jpg",
    gallery: [
      "/gallery/blog-merzouga-vs-zagora-which-desert-tour.jpg",
      "/gallery/blog-hero-sahara-dunes-golden.jpg",
      "/gallery/family-camel-trek-palmeraie-children.jpg",
      "/gallery/coastal-desert-camp-dusk-tents.jpg",
      "/gallery/caravan-dune-ridge-long-shadows.jpg",
    ],
    shortDescription:
      "Six days walking beside a camel caravan from the Draa Valley to the Chegaga dunes — no vehicle, no fixed camp, no road.",
    description:
      "This is the Sahara on foot. Not an hour on a camel at sunset, but six full days walking beside a caravan that carries the camp, from the last palms of the Draa Valley across the hamada to the 50 km dune sea at Erg Chegaga and out to M’hamid.\n\nYou walk roughly five to seven hours a day at the caravan’s pace, which is slower than yours. The camels carry the tents, the food and the water; you carry a day pack. Each night the crew makes camp wherever the day ended — a different place every time, with no facilities and no other travellers, because a mobile camp cannot be booked by anyone else.\n\nThe two ends are vehicle days: Marrakech over the Tizi n’Tichka to the Draa, and M’hamid back to Marrakech. Everything between is walking, and there is no road on that section to change your mind on.\n\nGraded moderate rather than hard: the terrain is flat and the altitude negligible, but the consecutive days and the sand make it a real trek. If you have walked a multi-day route before, you are ready for this.",
    highlights: [
      "Six days walking with a camel caravan — not a one-hour ride",
      "Erg Chegaga: 50 km of dunes, reached on foot rather than by 4x4",
      "A different wild camp every night, with no fixed site and no other groups",
      "The Draa Valley palm belt, the Abbes pass and the Oued Naam dunes",
      "Berber guide and cook travelling with you for the whole crossing",
      "Some of the darkest night skies in Morocco, five nights running",
    ],
    includes: [
      "Private transfers Marrakech ↔ the desert at both ends",
      "Licensed Berber desert guide (English and French)",
      "Camels and camel handlers to carry all luggage and equipment",
      "Cook, kitchen crew and all camp equipment",
      "All meals from dinner on day 1 to lunch on day 8",
      "Five nights in mobile desert camps",
      "Drinking water throughout the trek",
    ],
    excludes: [
      "International flights",
      "Accommodation in Marrakech (nights of day 1 and day 7)",
      "Travel insurance — required for this trek",
      "Sleeping bag (rental available on request)",
      "A camel to ride rather than walk beside (€30 per camel per day)",
      "Soft drinks and bottled beverages",
      "Tips for the guide, cook and camel handlers",
    ],
    itinerary: [
      {
        day: 1,
        meals: "D",
        title: "Marrakech — arrival and briefing",
        description:
          "Arrive in Marrakech and settle into your own hotel or riad (not included). Your guide meets you in the evening to run through the route, check kit and answer the questions everyone has before a first desert crossing. If you land early there is time for the medina.",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
      },
      {
        day: 2,
        title: "Marrakech → Draa Valley — meeting the caravan",
        description:
          "The long drive south over the Tizi n’Tichka pass, through Ouarzazate — Morocco's film capital, home to the Atlas Film Studios — and down the Draa Valley past Agdz and Zagora. In the late afternoon you leave the road at Faija to meet the camels, the handlers and the cook. First night under canvas, with the caravan loaded and ready.",
        stop: { name: "Draa Valley (Faija)", lat: 30.3167, lng: -5.8375 },
        meals: "B,L,D",
        stay: "Mobile desert camp",
        driving: "8–9 h",
        distance: "≈460 km",
      },
      {
        day: 3,
        title: "Draa Valley → the hamada",
        description:
          "The first full walking day. You leave the palm belt and cross onto the hamada — the stone desert — with the Jbel Bani ridge on the horizon. Lunch and a long rest at an oasis while the sun is high, then on to camp as the light goes.",
        stop: { name: "Hamada du Draa", lat: 30.1500, lng: -5.9500 },
        meals: "B,L,D",
        stay: "Mobile desert camp",
        walking: "6–7 h",
      },
      {
        day: 4,
        title: "Abbes pass → Erg Chegaga",
        description:
          "Over the Abbes pass and into sand. The dunes build through the morning until, by afternoon, you reach Erg Chegaga itself — the largest dune field in Morocco, 50 km long and 15 km wide. Arriving on foot after two days of walking is a different experience from stepping out of a 4x4.",
        stop: { name: "Erg Chegaga", lat: 29.841402, lng: -6.29299 },
        meals: "B,L,D",
        stay: "Mobile camp in the dunes",
        walking: "6–7 h",
      },
      {
        day: 5,
        title: "Erg Chegaga → Bougarne dunes",
        description:
          "A gentler day through the dune sea towards M’hamid, with the midday hours spent under tamarisk trees while the heat passes. The dunes here are quieter than Chegaga’s western edge, where the day-trip vehicles turn around.",
        stop: { name: "Erg Bougarne", lat: 29.8500, lng: -5.8500 },
        meals: "B,L,D",
        stay: "Mobile desert camp",
        walking: "5–6 h",
      },
      {
        day: 6,
        title: "Bougarne → Oued Naam",
        description:
          "An early start to walk in the cool, crossing a rocky plateau between two dune systems before dropping into the Oued Naam dunes. This is the emptiest section of the route — you are unlikely to see anyone outside your own group all day.",
        stop: { name: "Oued Naam", lat: 29.8000, lng: -5.7500 },
        meals: "B,L,D",
        stay: "Mobile desert camp",
        walking: "6–7 h",
      },
      {
        day: 7,
        title: "Oued Naam → M’hamid → Marrakech",
        description:
          "A last shorter walk through Regaga to M’hamid el Ghizlane, where the road restarts and the caravan ends. Say goodbye to the camel crew, then drive back up the Draa Valley to Marrakech for a bed, a shower and a tap.",
        stop: { name: "M’hamid el Ghizlane", lat: 29.8264, lng: -5.7222 },
        meals: "B,L,D",
        walking: "3 h",
        driving: "7–8 h",
      },
      {
        day: 8,
        meals: "B",
        title: "Marrakech — departure",
        description:
          "Breakfast, and time in the city if your flight allows, before you head to the airport.",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
      },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    featured: false,
    seoTitle: "8-Day Erg Chegaga Camel Trek from Marrakech",
    seoDescription:
      "Walk the Sahara with a camel caravan: six days on foot from the Draa Valley to the Erg Chegaga dunes and M'hamid. From €765 pp for 5+.",
    faq: [
      {
        q: "Do I ride the camel or walk?",
        a: "You walk. The camels carry the tents, food, water and your luggage — you carry only a day pack. That is what makes this a trek rather than a camel ride. If you would rather ride part of the way, a riding camel can be added for about €30 per camel per day, arranged before departure.",
      },
      {
        q: "How hard is it, really?",
        a: "Moderate. You walk five to seven hours a day for six consecutive days, but the ground is flat, there is no altitude, and the caravan sets a slow pace. The difficulty is the repetition and the sand rather than any single hard day. Anyone who has done a multi-day walking route before will manage it comfortably.",
      },
      {
        q: "What are the camps like?",
        a: "Mobile and basic, which is the point. The crew pitches traditional Berber tents wherever the day ends, so it is a different site every night, with no fixed structures, no electricity and no washblock — a toilet tent is set up at each camp. In exchange you sleep somewhere no vehicle can reach and where no other group is staying. Our [desert camp guide](/en/blog/morocco-desert-camp-what-its-really-like) covers the tents, bathrooms and food.",
      },
      {
        q: "Is there a minimum number of people?",
        a: "Yes — two. Trips longer than seven days need a minimum of two travellers to run, because a full camel crew, guide and cook go out regardless of headcount. The per-person price falls sharply as the group grows: €1,352 each for two, €909 each for four and €765 each from five upwards.",
      },
      {
        q: "When is the best time to go?",
        a: "October to May. Summer in this part of the Sahara reaches temperatures that make multi-day walking genuinely unsafe, so we do not run the trek from June to September. The clearest, coldest nights — and the best stars — are December through February, when a warm sleeping bag matters.",
      },
      {
        q: "How is this different from your 3-day Erg Chegaga tour?",
        a: "The [3-day tour](/en/tours/erg-chegaga-3day-marrakech) reaches the same dunes by 4x4 and stays at a fixed camp, and it is the right choice if you have three days. This is eight days on foot: you approach Chegaga across two days of desert, sleep in a different wild camp each night, and continue through the dunes to M'hamid rather than turning around.",
      },
    ],
  },
  {
    id: "44",
    slug: "shared-merzouga-3day-marrakech",
    relatedPosts: ["private-vs-shared-desert-tour-morocco", "how-many-days-sahara-desert-morocco", "marrakech-to-merzouga-route-guide", "merzouga-travel-guide", "what-to-pack-desert-tour-morocco", "3-day-sahara-tour-cost-marrakech", "merzouga-3-day-tour-cost", "morocco-desert-camp-what-its-really-like", "morocco-desert-in-winter-guide"],
    title: "Merzouga Desert from Marrakech — 3-Day Shared Tour",
    category: "desert",
    origin: "marrakech",
    difficulty: "easy",
    duration: "3 days / 2 nights",
    groupSize: "Up to 16 people",
    tourType: "shared",
    reviewCount: 0,
    // Not rendered: cards show TRIPADVISOR.rating site-wide. Mirrors the real
    // business rating so the 1-5 invariant holds; reviewCount stays 0, which is
    // the truthful number for a product with no reviews of its own yet.
    rating: 5.0,
    // Shared seat. From two people travelling together everyone pays the same
    // €120 and shares a room and a tent; someone travelling alone has the room and the tent
    // to themselves, which costs more, so a solo seat is €160 (owner, 2026-10-19).
    // Beyond two the price stays flat: the minibus runs whether you book or not.
    groupPricing: [{ minPeople: 1, price: 160 }, { minPeople: 2, price: 120 }],
    price: 160,
    depositAmount: 32,
    heroImage: "/gallery/camel-caravan-sunflare-dunes.jpg",
    gallery: [
      "/gallery/tours-desert-4day-marrakech.jpg",
      "/gallery/tours-erg-chegaga-3day-marrakech.jpg",
      "/gallery/tours-merzouga-stargazing-desert-tour.jpg",
      "/gallery/camel-caravan-dune-crest-walker.jpg",
      "/gallery/desert-campfire-night-guests.jpg",
    ],
    shortDescription:
      "The classic Marrakech to Merzouga run on a shared daily departure — Aït Ben Haddou, the gorges, and a night in the Erg Chebbi dunes.",
    description:
      "The same route as our private 3-day tour, on a fixed daily departure you share with other travellers. Over the Tizi n'Tichka pass, past the UNESCO ksar at Aït Ben Haddou, through the Dades and Todra gorges, then a camel ride into Erg Chebbi and a night at a desert camp. You give up the flexibility to stop where you like; you get the Sahara at a third of the private price.",
    highlights: [
      "Tizi n'Tichka pass through the High Atlas",
      "UNESCO Ksar of Aït Ben Haddou",
      "Dades and Todra gorges",
      "Camel trek into the Erg Chebbi dunes at sunset",
      "Night in a Berber desert camp",
    ],
    includes: [
      "Transport in a shared air-conditioned minibus",
      "Two nights accommodation (hotel + desert camp)",
      // "at the camp" until 2026-09-13. It read as camp-only and was quoted to
      // a client that way, when dinner is in fact included on BOTH nights.
      "Dinner and breakfast on both nights",
      "Camel trek at sunset",
      "English or French speaking driver",
    ],
    excludes: ["Lunches", "Drinks", "Tips", "Entry fees"],
    itinerary: [
      {
        day: 1,
        driving: "≈7 h",
        distance: "≈420 km",
        title: "Marrakech → Aït Ben Haddou → Dades Gorges",
        description:
          "Depart Marrakech around 7:00 am and cross the Tizi n'Tichka pass. Stop at Aït Ben Haddou — the Game of Thrones and Gladiator kasbah — and at Ouarzazate, Morocco's film capital, then continue along the Valley of a Thousand Kasbahs. Night in the Dades Gorges.",
        stop: { name: "Dades Gorges", lat: 31.51, lng: -5.9424 },
      },
      {
        day: 2,
        driving: "≈5 h",
        distance: "≈300 km",
        title: "Dades → Todra Gorge → Merzouga",
        description:
          "Morning in the Todra Gorge, then on via Erfoud to Merzouga. Camel trek into the dunes at sunset, dinner and drumming at camp.",
        stop: { name: "Erg Chebbi, Merzouga", lat: 31.138236, lng: -3.970775 },
      },
      {
        day: 3,
        driving: "≈9 h",
        distance: "≈560 km",
        title: "Sunrise over the dunes → Marrakech",
        description:
          "Sunrise over Erg Chebbi, then the long drive back to Marrakech via Alnif, Tazarine and Ouarzazate. Arrive early evening.",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
      },
    ],
    faq: [
      { q: "How is this different from the private 3-day tour?", a: "Route and overnight stops are the same. What differs is the vehicle and the pace: you share an air-conditioned minibus with up to sixteen others on a fixed schedule, so stops are set rather than yours to choose. The [private version](/en/tours/sahara-3day-marrakech) gives you your own 4x4 and driver-guide, and the freedom to stop where you like — at a higher price per person." },
      { q: "How many people are on a shared departure?", a: "Up to sixteen, and often fewer outside high season. You will be with travellers from several countries; the driver speaks English or French." },
      { q: "What is not included?", a: "Lunches, drinks, tips and entry fees. Dinner and breakfast are included on both nights — at the hotel in the Dades and at the desert camp — as are both nights of accommodation and the sunset camel trek." },
      { q: "Do shared departures run every day?", a: "Yes, daily year-round. Very small groups in low season are occasionally merged with the following day's departure — you would be told before booking, not on the morning." },
      { q: "Is it more expensive if I travel alone?", a: "A little. From two people travelling together, everyone pays €120 each and shares a room at the Dades hotel and a tent at the desert camp. Travelling alone costs €160, because you have the hotel room and the tent to yourself." },
      { q: "Is the camel ride both ways?", a: "No. The camel ride is one way, at sunset, from the edge of the dunes to the desert camp." },
      { q: "Are sandboarding or a 4x4 trip included?", a: "No. Neither is part of the shared tour, and there is no 4x4 option on it: the whole trip is in the shared minibus. If you want a private 4x4, your own stops and sandboarding on the dunes, look at our [private 3-day tour](/en/tours/sahara-3day-marrakech)." },
      { q: "Can I have a tent with its own bathroom?", a: "Yes, for €50 per person more. The standard shared tents have beds and blankets, with a shared bathroom block and no heater; the upgraded tent has its own bathroom and a heater, which matters on winter nights. Ask for it when you book." },
      { q: "What time do we leave and get back?", a: "We pick you up at your hotel or riad in Marrakech around 7:00 am on day one, and you are back in Marrakech in the early evening of day three." },
      { q: "How do I book, and what if I need to cancel?", a: "Send an enquiry from this page or message us on WhatsApp; we confirm availability before you pay anything. A deposit of 20% of the tour price secures your dates, and the balance is paid on the first day in cash (euros, dirhams, US dollars or British pounds) or by a bank transfer that has reached us beforehand. We do not take cards. Cancellation is free up to 14 days before departure; after that the fee is 50% of the total, and a no-show is charged in full." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    brief: [
      "This shared 3-day departure follows the same classic highway route from Marrakech to Merzouga as our private tour, at a fraction of the cost for solo travellers and couples. You travel in a shared air-conditioned minibus of up to 16 people, departing Marrakech on day one via Aït Ben Haddou to the Dades Gorges (about 420 km, 7 hours), continuing through the Todra Gorge to Erg Chebbi on day two (about 300 km, 5 hours), and returning to Marrakech on day three (about 560 km, 9 hours).",
      "Because seats are priced flat rather than per vehicle, this option works best for one or two people keeping a close eye on budget. A solo traveller pays slightly more than the two-person rate because one person occupies a hotel room and desert tent alone rather than sharing. Once a party reaches four or more people, it is worth comparing the total against our private 3-day tour, where the vehicle cost splits across your group.",
      "Accommodation is one night in a hotel in the Dades Gorges and one night in a desert camp at Erg Chebbi, with dinner and breakfast included on both nights plus the sunset camel ride and an English- or French-speaking driver. Standard shared-tour tents have beds and blankets with a shared bathroom block and no heater; if you want a private bathroom and a heater in your tent, that upgrade can be added when you book. Lunches, drinks, monument entry fees and optional tips are separate.",
      "Pick the shared departure if you want the Erg Chebbi dunes and sunset camel ride at the lowest price and are happy travelling on a fixed group timetable. If you want flexible photo stops, a private 4x4, or an en-suite desert camp included as standard, the private 3-day Marrakech to Merzouga tour is the right fit.",
    ],
    seoTitle: "Shared 3-Day Merzouga Desert Tour — €120",
    seoDescription: "Shared daily departure from Marrakech to Erg Chebbi: Aït Ben Haddou, the Dades and Todra gorges, camel trek and desert camp. €120 pp for 2+, €160 solo.",
    featured: false,
  },
  {
    id: "45",
    slug: "shared-zagora-2day-marrakech",
    relatedPosts: ["private-vs-shared-desert-tour-morocco", "how-many-days-sahara-desert-morocco", "zagora-desert-guide", "merzouga-vs-zagora-which-desert-tour", "what-to-pack-desert-tour-morocco", "zagora-2-day-tour-cost", "morocco-desert-camp-what-its-really-like"],
    brief: [
      "Zagora is the closest desert overnight to Marrakech, and that is the entire reason to choose it. The route runs over the Tizi n'Tichka pass, past Aït Ben Haddou and Ouarzazate, into the Draa Valley palm groves, then a camel ride into the dunes for dinner, drumming and a night at camp. Day two returns the same way. Roughly 360 km and about 8 hours each way.",
      "Be honest with yourself about the dunes before booking. Zagora's are small — nothing like the 150-metre walls at Erg Chebbi — because Zagora is a desert town with sand rather than a great erg. That is the trade you are making for a trip that fits in two days instead of three or four. People who go expecting Lawrence of Arabia are disappointed; people who go knowing this is the short version enjoy it.",
      "At €85 per person for two or more it is the cheapest desert night we run. Travelling alone costs €105, because you have a camp tent to yourself. You travel in an air-conditioned minibus with up to sixteen others and an English- or French-speaking driver. The deposit is €17 per person, or €21 travelling alone. Included: transport, the camp night, dinner and breakfast, and the camel ride.",
      "Not included: lunches, drinks, tips and entry fees — Aït Ben Haddou in particular has a charge at the site. Budget for those separately so the day does not surprise you.",
      "If you have three or four days, Merzouga and Erg Chebbi are the better desert. If you have two days, or you would rather spend the difference elsewhere in Morocco, this does the job honestly: a real night under canvas in the south, at a price that leaves the rest of your trip intact.",
    ],
    title: "Zagora Desert from Marrakech — 2-Day Shared Tour",
    category: "desert",
    origin: "marrakech",
    difficulty: "easy",
    duration: "2 days / 1 night",
    groupSize: "Up to 16 people",
    tourType: "shared",
    reviewCount: 0,
    // Not rendered: cards show TRIPADVISOR.rating site-wide. Mirrors the real
    // business rating so the 1-5 invariant holds; reviewCount stays 0, which is
    // the truthful number for a product with no reviews of its own yet.
    rating: 5.0,
    // Shared seat: €85 each from two people travelling together, who share a
    // camp tent; €105 alone, with the tent to themselves (owner, 2026-10-19).
    groupPricing: [{ minPeople: 1, price: 105 }, { minPeople: 2, price: 85 }],
    price: 105,
    depositAmount: 21,
    heroImage: "/gallery/tours-erg-chegaga-3day-marrakech.jpg",
    gallery: [
      "/gallery/tours-erg-chegaga-3day-marrakech.jpg",
      "/gallery/blog-hero-sahara-dunes-golden.jpg",
      "/gallery/camels-resting-acacia-tree.jpg",
      "/gallery/trekkers-crossing-dune-field.jpg",
    ],
    shortDescription:
      "The shortest route to a desert night — over the Atlas to the Draa Valley, a camel ride and a camp under the stars.",
    description:
      "Zagora is the closest desert overnight to Marrakech, which is exactly its appeal: one long driving day instead of two. Over the Tizi n'Tichka, past Aït Ben Haddou and Ouarzazate, into the Draa Valley palm groves, then a camel ride to a camp for dinner and drumming. The dunes are smaller than Erg Chebbi — this is the trade for the shorter trip.",
    highlights: [
      "Tizi n'Tichka pass and Aït Ben Haddou",
      "Draa Valley palm groves",
      "Camel ride into the Zagora dunes",
      "Night in a Berber camp with dinner and music",
    ],
    includes: [
      "Transport in a shared air-conditioned minibus",
      "One night in a desert camp",
      "Dinner and breakfast",
      "Camel ride",
      "English or French speaking driver",
    ],
    excludes: ["Lunches", "Drinks", "Tips", "Entry fees"],
    itinerary: [
      {
        day: 1,
        driving: "≈8 h",
        distance: "≈360 km",
        title: "Marrakech → Aït Ben Haddou → Zagora",
        description:
          "Early departure over the Tizi n'Tichka. Stops at Aït Ben Haddou — the Game of Thrones and Gladiator kasbah — and at Ouarzazate, Morocco's film capital, then south through the Draa Valley. Camel ride into the dunes at sunset, dinner at camp.",
        stop: { name: "Zagora, Draa Valley", lat: 30.3323, lng: -5.8366 },
      },
      {
        day: 2,
        driving: "≈8 h",
        distance: "≈360 km",
        title: "Sunrise → Marrakech",
        description:
          "Sunrise over the dunes, breakfast at camp, then the drive back to Marrakech through the Draa Valley and over the Atlas. Arrive late afternoon.",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
      },
    ],
    faq: [
      { q: "Zagora or Merzouga?", a: "Zagora is closer — one driving day rather than two — but its dunes are low and scrubby. Erg Chebbi at Merzouga is the tall golden sand sea most people picture, and it needs the [3-day trip](/en/tours/shared-merzouga-3day-marrakech). If your time is tight, Zagora; if you want the dunes from the photographs, Merzouga." },
      { q: "How long is the driving?", a: "About eight hours each way. It is a long day in the vehicle for one desert night, which is the honest trade-off of the two-day format." },
      { q: "What is the camp like?", a: "Traditional Berber tents, each with its own bathroom with hot water and a heater, dinner and breakfast, and usually drumming after the meal. It is simple rather than luxurious. See [what a Sahara desert camp is actually like](/en/blog/morocco-desert-camp-what-its-really-like) for the tents, bathrooms and food." },
      { q: "Is it more expensive if I travel alone?", a: "A little. From two people travelling together, everyone pays €85 each and shares a tent at the camp. Travelling alone costs €105, because you have the tent to yourself." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    seoTitle: "Shared 2-Day Zagora Desert Tour — €85",
    seoDescription: "Shared daily departure to the Zagora dunes: Tizi n'Tichka, Aït Ben Haddou, the Draa Valley, a camel ride and a Berber camp. €85 pp for 2+, €105 solo.",
    featured: false,
  },
  {
    id: "46",
    slug: "shared-ouzoud-waterfalls-day-trip",
    relatedPosts: ["private-vs-shared-desert-tour-morocco", "best-day-trips-from-agadir", "how-many-days-do-you-need-in-morocco", "ouzoud-waterfalls-day-trip-cost"],
    title: "Ouzoud Waterfalls — Shared Day Trip from Marrakech",
    category: "day-tours",
    origin: "marrakech",
    difficulty: "easy",
    duration: "1 day",
    groupSize: "Up to 16 people",
    tourType: "shared",
    reviewCount: 0,
    // Not rendered: cards show TRIPADVISOR.rating site-wide. Mirrors the real
    // business rating so the 1-5 invariant holds; reviewCount stays 0, which is
    // the truthful number for a product with no reviews of its own yet.
    rating: 5.0,
    groupPricing: [{ minPeople: 1, price: 40 }],
    price: 40,
    depositAmount: 8,
    heroImage: "/gallery/tours-ouzoud-waterfalls-day-trip.jpg",
    gallery: ["/gallery/tours-ouzoud-waterfalls-day-trip.jpg"],
    shortDescription:
      "North Africa's highest waterfall on a shared daily departure — 110 m of cascades, wild macaques and a boat ride at the base.",
    description:
      "The Ouzoud Falls drop 110 metres in three stages through a gorge full of olive groves and old watermills, with a resident colony of wild Barbary macaques along the upper trail. A shared minibus leaves Marrakech each morning; you walk down to the base, take the small boat under the spray, and are back in the city by evening.",
    highlights: [
      "The 110 m Ouzoud cascades, highest in North Africa",
      "Wild Barbary macaques on the gorge trail",
      "Boat ride at the foot of the falls",
      "Traditional watermills still grinding",
    ],
    includes: [
      "Round-trip transport in a shared minibus",
      "Local guide at the falls",
      "Mineral water",
    ],
    excludes: ["Lunch", "Boat ride ticket", "Tips"],
    itinerary: [
      {
        day: 1,
        walking: "2–3 h",
        driving: "≈2.5 h each way",
        distance: "≈150 km each way",
        title: "Full Day — Ouzoud Waterfalls",
        description:
          "Depart Marrakech around 8:00 am, arriving Ouzoud mid-morning. Guided walk down the gorge to the base of the falls, boat ride, macaque spotting, free time for lunch overlooking the cascades. Back in Marrakech by early evening.",
        stop: { name: "Ouzoud Falls, Middle Atlas", lat: 32.0152, lng: -6.7189 },
      },
    ],
    faq: [
      { q: "How much walking is there?", a: "Two to three hours at your own pace. The gorge trail descends to the base of the falls and climbs back, on steps and packed earth — no scrambling, but it is a real descent and return." },
      { q: "Will we see the monkeys?", a: "Ouzoud has a resident colony of wild Barbary macaques along the upper trail and sightings are common, though they are wild animals and never guaranteed. Please do not feed them." },
      { q: "Is the boat ride included?", a: "No — the small boats at the base of the falls are run locally and cost a few dirhams, paid on the day. Transport, the guide and water are included." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    seoTitle: "Shared Ouzoud Waterfalls Day Trip — €40",
    seoDescription: "Shared daily departure to the Ouzoud Falls: 110 m cascades, wild Barbary macaques, gorge walk and boat ride. Round-trip from Marrakech, €40 per person.",
    featured: false,
  },
  {
    id: "47",
    slug: "shared-agafay-dinner-camel-ride",
    relatedPosts: ["private-vs-shared-desert-tour-morocco", "agafay-desert-marrakech-guide", "agafay-vs-merzouga-vs-zagora", "agafay-desert-evening-cost"],
    title: "Agafay Desert — Dinner, Camel Ride & Fire Show",
    category: "day-tours",
    origin: "marrakech",
    difficulty: "easy",
    duration: "Half day / evening",
    groupSize: "Up to 20 people",
    tourType: "shared",
    reviewCount: 0,
    // Not rendered: cards show TRIPADVISOR.rating site-wide. Mirrors the real
    // business rating so the 1-5 invariant holds; reviewCount stays 0, which is
    // the truthful number for a product with no reviews of its own yet.
    rating: 5.0,
    groupPricing: [{ minPeople: 1, price: 30 }],
    price: 30,
    depositAmount: 6,
    heroImage: "/gallery/agafay-camp-lanterns-evening.jpg",
    gallery: [
      "/gallery/agafay-fire-breathing-audience.jpg",
      "/gallery/agafay-camel-line-ridge.jpg",
      "/gallery/agafay-dinner-sunset-long-tables.jpg",
    ],
    shortDescription:
      "An evening in the stone desert forty minutes from Marrakech — camel ride at sunset, dinner under the stars and a fire show.",
    description:
      "Agafay is a rocky desert rather than a sand sea, and its appeal is proximity: forty minutes from Marrakech, with the Atlas on the horizon and no light pollution. The evening runs camel ride at golden hour, then dinner in a camp with music and a fire show, and back to your riad the same night. It is not the Sahara, and we say so — but as an evening out it is hard to beat.",
    highlights: [
      "Camel ride across the Agafay stone desert at sunset",
      "Dinner in a desert camp with the High Atlas on the skyline",
      "Live music and fire show",
      "Back in Marrakech the same evening",
    ],
    includes: [
      "Round-trip transfer from your Marrakech riad or hotel",
      "Camel ride",
      "Three-course dinner",
      "Live music and fire show",
    ],
    excludes: ["Drinks beyond water and tea", "Tips", "Quad biking or other extras"],
    itinerary: [
      {
        day: 1,
        driving: "≈40 min each way",
        distance: "≈30 km each way",
        title: "Evening — Agafay Desert",
        description:
          "Pick-up from your riad in the late afternoon. Camel ride across the stone desert as the light goes, then dinner at the camp with music and a fire show. Return to Marrakech around 10:30 pm.",
        stop: { name: "Agafay Desert", lat: 31.4333, lng: -8.1500 },
      },
    ],
    faq: [
      { q: "Is Agafay the Sahara?", a: "No, and any operator telling you otherwise is selling you something. Agafay is a rocky, lunar-looking desert about 30 km from Marrakech — no sand dunes. It is a genuinely beautiful evening and a poor substitute for Erg Chebbi. For real dunes you need [Merzouga](/en/tours/shared-merzouga-3day-marrakech) or [Zagora](/en/tours/shared-zagora-2day-marrakech)." },
      { q: "What time does it finish?", a: "Back at your riad around 10:30 pm. Pick-up is mid to late afternoon depending on the season and sunset time." },
      { q: "Is it suitable for children?", a: "Yes — it is short, there is no walking to speak of, and the camel ride and fire show tend to be the highlight of the trip for younger children." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    seoTitle: "Shared Agafay Dinner & Camel Ride — €30",
    seoDescription: "Evening in the Agafay stone desert: sunset camel ride, three-course dinner, live music and a fire show, 40 minutes from Marrakech. €30 per person.",
    featured: false,
  },
  {
    id: "48",
    slug: "shared-essaouira-day-trip",
    relatedPosts: ["private-vs-shared-desert-tour-morocco", "essaouira-day-trip-from-agadir", "best-day-trips-from-agadir"],
    title: "Essaouira — Shared Day Trip from Marrakech",
    category: "day-tours",
    origin: "marrakech",
    difficulty: "easy",
    duration: "1 day",
    groupSize: "Up to 16 people",
    tourType: "shared",
    reviewCount: 0,
    // Not rendered: cards show TRIPADVISOR.rating site-wide. Mirrors the real
    // business rating so the 1-5 invariant holds; reviewCount stays 0, which is
    // the truthful number for a product with no reviews of its own yet.
    rating: 5.0,
    groupPricing: [{ minPeople: 1, price: 30 }],
    price: 30,
    depositAmount: 6,
    heroImage: "/gallery/blog-essaouira-day-trip-from-agadir.jpg",
    gallery: ["/gallery/blog-essaouira-day-trip-from-agadir.jpg"],
    shortDescription:
      "The Atlantic port city on a shared daily departure — ramparts, blue fishing boats, the medina and argan cooperatives on the road.",
    description:
      "Essaouira is a fortified port on the Atlantic, three hours west of Marrakech: whitewashed and blue, walkable, and far cooler than the city in summer. The shared day trip stops at an argan cooperative on the way, then leaves you several free hours in the UNESCO medina, on the ramparts and at the fishing harbour before the drive back.",
    highlights: [
      "UNESCO-listed medina and 18th-century ramparts",
      "The blue fishing fleet in the working harbour",
      "Argan oil cooperative on the Marrakech road",
      "Atlantic air and a long beach",
    ],
    includes: [
      "Round-trip transport in a shared air-conditioned minibus",
      "Stop at an argan cooperative",
      "Free time in the medina",
    ],
    excludes: ["Lunch", "Guide inside the medina", "Tips"],
    itinerary: [
      {
        day: 1,
        driving: "≈3 h each way",
        distance: "≈190 km each way",
        title: "Full Day — Essaouira",
        description:
          "Depart Marrakech around 8:00 am, stopping at an argan cooperative en route. Arrive Essaouira late morning with free time for the medina, ramparts, harbour and lunch. Depart mid-afternoon, back in Marrakech early evening.",
        stop: { name: "Essaouira Medina", lat: 31.5125, lng: -9.7700 },
      },
    ],
    faq: [
      { q: "How long do we actually get in Essaouira?", a: "Roughly four to five hours, which is enough for the medina, the ramparts, the harbour and a leisurely lunch. It is not enough to add the beach at any length — for that, stay overnight." },
      { q: "Is a guide included in the medina?", a: "No. You have free time to explore on your own, which most people prefer in a town this walkable. Transport and the argan stop are included." },
      { q: "Is the argan stop a sales pitch?", a: "It is a working women's cooperative where you can watch the pressing and buy if you want to. Nobody obliges you to." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech — your hotel or riad" },
    seoTitle: "Shared Essaouira Day Trip — €30",
    seoDescription: "Shared daily departure to Essaouira: UNESCO medina, 18th-century ramparts, the blue fishing harbour and an argan cooperative en route. €30 per person.",
    featured: false,
  },
  {
    id: "50",
    slug: "morocco-highlights-toubkal-sahara-8day",
    title: "8-Day Morocco Highlights: Toubkal Summit and Sahara Desert",
    category: "trekking",
    origin: "marrakech",
    difficulty: "challenging",
    duration: "8 days / 7 nights",
    groupSize: "Up to 14 people",
    // Shared, not private: this is a set-date departure sold by the seat.
    tourType: "shared",
    // Both fields are @deprecated placeholders (see the Tour interface): not
    // rendered and not emitted as schema. reviewCount stays 0 because this
    // departure has genuinely not run yet; rating carries the neutral 5 the
    // invariant test requires rather than a fabricated score.
    reviewCount: 0,
    rating: 5,
    // EUR 1126 per seat: +EUR 59 (one refuge night) on 2026-11-13 after the Toubkal refuge raised
    // its prices; EUR 1067 after the owner raised it 20% on 2026-10-09 (was EUR 889).
    // No groupPricing: the seat price is flat by design -- see fixedDeparture
    // on the Tour interface for why the ladder does not apply here.
    price: 1126,
    fixedDeparture: {
      dates: ["2027-02-08", "2027-03-05", "2027-03-12", "2027-03-26", "2027-04-05", "2027-04-15"],
      seatsTotal: 14,
      // EUR 1164 (+59 on 2026-11-13; 1105 after the 2026-10-09 +20%, 921 before) -- the standard rate this trip sells at outside the launch
      // promotion. A real price, not an invented anchor: if the discount ever
      // becomes the permanent rate, delete this field rather than keep showing
      // a figure nobody pays.
      listPrice: 1164,
    },
    depositAmount: 225,
    heroImage: "/gallery/toubkal-summit-guide-thumbs-up.jpg",
    gallery: [
      "/gallery/toubkal-summit-ridge-climbers.jpg",
      "/gallery/toubkal-refuge-summer-approach.jpg",
      "/gallery/blog-ait-benhaddou-guide.jpg",
      "/gallery/blog-dades-valley-gorges-guide.jpg",
      "/gallery/camel-caravan-dune-crest-sand-sea.jpg",
      "/gallery/jemaa-el-fna-dusk-rooftop.jpg",
          "/gallery/toubkal-refuge-approach-trekkers.jpg",
      "/gallery/toubkal-cirque-meltwater-stream.jpg",
      "/gallery/atlas-valley-pines-sunrise-haze.jpg",
],
    shortDescription:
      "North Africa's highest summit and the dunes of Erg Chebbi in one 8-day trip, on set departures of 14 seats.",
    description:
      "This is the trip that puts Morocco's two extremes in a single week: Jbel Toubkal at 4,167 m, and the sand sea at Erg Chebbi. You start and finish in a Marrakech riad, climb to the Toubkal refuge and summit at sunrise, then drop out of the mountains and drive south through Ait Ben Haddou, the Dades and Todra gorges to the desert, riding camels into the dunes for a night under canvas. It is one continuous route with one guide, which is why it works as eight days and not as two separate tours bolted together. Unlike our private departures, this one runs on set dates with a fixed number of seats.",
    highlights: [
      "Summit Jbel Toubkal at 4,167 m -- the highest peak in North Africa",
      "Sleep at the Toubkal refuge (3,207 m) and at Gite Panorama in Imlil",
      "Ait Ben Haddou, the UNESCO-listed earthen kasbah on the old caravan road",
      "The Dades and Todra gorges on the drive south",
      "Camel ride into Erg Chebbi and a night in a desert camp",
      "Guided walk through the Marrakech medina on the final full day",
    ],
    includes: [
      "All airport transfers, arrival and departure",
      "Full meals throughout the trek",
      "Accommodation on half board -- riad, gite, refuge and desert camp",
      "Licensed mountain guide",
      "Mules on the trek and the camel ride at Erg Chebbi",
      "Lunches during the desert leg",
    ],
    excludes: [
      "Dinner in Marrakech",
      "Travel insurance",
      "Tips for guide, muleteers and camp staff",
      "Crampons and ice axe in winter (rental available)",
    ],
    itinerary: [
      {
        day: 1,
        stay: "Riad, Marrakech",
        title: "Arrival in Marrakech",
        description:
          "Airport transfer to your riad in the medina. The rest of the day is yours to settle in and adjust. Dinner in Marrakech is not included, so you are free to eat where you like.",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
      },
      {
        day: 2,
        meals: "B,L,D",
        stay: "Toubkal Refuge",
        driving: "1.5 h",
        walking: "5 h",
        ascent: "+1,470 m",
        title: "Marrakech to Imlil, then up to the Toubkal Refuge (3,207 m)",
        description:
          "Drive to Imlil (1,740 m), the trailhead village, and meet the mules. Trek up the Mizane Valley past the Sidi Chamharouch shrine to the refuge. Early night before summit day.",
        stop: { name: "Toubkal Refuge", lat: 31.063483, lng: -7.937584 },
      },
      {
        day: 3,
        meals: "B,L,D",
        stay: "Gite Panorama, Imlil",
        walking: "8-9 h",
        ascent: "+960 m / -2,430 m",
        title: "Toubkal summit (4,167 m), then down to Imlil",
        description:
          "A pre-dawn start for the summit, on the top for sunrise over the Atlas and the Sahara haze beyond. Descend all the way to Imlil and sleep at Gite Panorama -- a real bed and a hot shower after two days on the mountain.",
        stop: { name: "Jbel Toubkal Summit", lat: 31.060297, lng: -7.915258 },
      },
      {
        day: 4,
        meals: "B,D",
        stay: "Hotel, Dades",
        driving: "7-8 h",
        distance: "~330 km",
        title: "Imlil to Ait Ben Haddou and the Dades Gorges",
        description:
          "Leave the mountains over the Tizi n'Tichka pass and stop at Ait Ben Haddou, the UNESCO-listed kasbah on the old Saharan caravan route. Continue through Ouarzazate — Morocco's film capital, home to the Atlas Film Studios — to the Dades Gorges for the night.",
        stop: { name: "Ait Ben Haddou", lat: 31.0472, lng: -7.1319 },
      },
      {
        day: 5,
        meals: "B,L,D",
        stay: "Desert camp, Erg Chebbi",
        driving: "5-6 h",
        distance: "~290 km",
        title: "Dades to Todra Gorge, then camels into Erg Chebbi",
        description:
          "Walk into the Todra Gorge, where the walls close to a few metres apart and rise 300 m. Drive on to Merzouga and swap the vehicle for camels, riding into the dunes to reach camp before sunset.",
        stop: { name: "Erg Chebbi, Merzouga", lat: 31.138236, lng: -3.970775 },
      },
      {
        day: 6,
        meals: "B,L,D",
        stay: "Riad, Marrakech",
        driving: "9-10 h",
        distance: "~560 km",
        title: "Merzouga back to Marrakech",
        description:
          "Sunrise over the dunes, then the long drive back across the Draa Valley and over the High Atlas to Marrakech. It is a full day on the road -- the trade-off for reaching the real sand sea rather than the nearer dunes.",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
      },
      {
        day: 7,
        meals: "B",
        stay: "Riad, Marrakech",
        walking: "3-4 h",
        title: "Guided medina tour and a free evening",
        description:
          "A guided walk through the Marrakech medina -- the souks, the tanners' quarter and the historic core -- ending in the early afternoon. The evening is yours; dinner in Marrakech is not included.",
        stop: { name: "Marrakech Medina", lat: 31.6258, lng: -7.9891 },
      },
      {
        day: 8,
        meals: "B",
        title: "Departure",
        description: "Transfer to Marrakech Menara airport in time for your flight.",
      },
    ],
    faq: [
      { q: "How fit do I need to be for the Toubkal section?", a: "Fit enough for two long consecutive days, the second of which is roughly nine hours with a pre-dawn start. There is no technical climbing, no rope and no scrambling -- it is a long walk at altitude. If you can walk six hours in hill country without dreading the next day, you are ready." },
      { q: "Is this a private trip?", a: "No. This is a set-date departure with 14 seats, so you travel with other people who booked the same date. That is what makes the per-person price flat rather than dependent on your group size. If you would rather have the route to yourselves, ask us and we will quote it privately." },
      { q: "What is the weather like on these dates?", a: "The departures span March to mid-April, and the mountain changes across that window. March is still winter on Toubkal -- snow on the upper slopes and sub-zero at the summit at dawn, and crampons and an ice axe are needed where conditions require them: they are not included, and you rent them in Imlil. April is still inside the snow season, which runs from November to April, and the summit can be below freezing before sunrise. The desert leg is the opposite on every date: warm days and cold, clear nights." },
      { q: "Why is day 6 such a long drive?", a: "Because Erg Chebbi is the real sand sea, roughly 560 km from Marrakech. Operators who promise a short desert transfer are usually going to the much smaller dunes at Zagora. We think the extra hours buy something worth having." },
      { q: "What does the 14-seat limit actually mean?", a: "The departure closes when 14 seats are sold. We cap it there because the Toubkal refuge and the desert camp both have finite space, and because a guide can only look after so many people on a summit morning." },
    ],
    meetingPoint: { lat: 31.6295, lng: -7.9811, name: "Marrakech Menara Airport -- we collect you" },
    seoTitle: "8-Day Toubkal Summit and Sahara Desert Tour",
    seoDescription:
      "Toubkal (4,167 m) and the Erg Chebbi dunes in one 8-day trip from Marrakech. Six set departures from 8 February 2027, 14 seats, €1,126 pp — was €1,164.",
    featured: true,
  },
  {
    id: "49",
    slug: "casablanca-fes-sahara-marrakech-5day",
    relatedPosts: ["morocco-imperial-cities-route-guide", "5-days-in-morocco-itinerary", "morocco-desert-camp-what-its-really-like", "how-booking-a-morocco-tour-works", "stairway-to-heaven-land-art-erfoud", "fes-medina-travel-guide", "morocco-unesco-sites-film-locations"],
    title: "Casablanca to Marrakech — 5-Day Imperial Cities & Sahara",
    category: "cultural",
    origin: "casablanca",
    difficulty: "easy",
    duration: "5 days / 4 nights",
    groupSize: "1–12 people",
    tourType: "private",
    reviewCount: 0,
    // Not rendered: cards show TRIPADVISOR.rating site-wide. Mirrors the real
    // business rating so the 1-5 invariant holds; reviewCount stays 0, which is
    // the truthful number for a product with no reviews of its own yet.
    rating: 5.0,
    // SET FROM THE OWNER'S EUR PARTY TOTALS: 1380 / 1650 / 1960 / 2369 /
    // 2675 / 2819 EUR for parties of one to six. groupPricing is PER PERSON,
    // so each total is divided by the party size and rounded to the euro
    // (a party total can land a euro off the quoted one, e.g. 3 x 653).
    //
    // The party totals rise strictly across 1-6, so no group is ever better off
    // booking a phantom extra traveller -- the inversion trap documented on
    // sahara-3day-marrakech.
    price: 1380,
    depositAmount: 276,
    groupPricing: [
      { minPeople: 1, price: 1380 },
      { minPeople: 2, price: 825 },
      { minPeople: 3, price: 653 },
      { minPeople: 4, price: 592 },
      { minPeople: 5, price: 535 },
      { minPeople: 6, price: 470 },
    ],
    // Hero and gallery follow the itinerary north to south. The Rabat and
    // Volubilis photographs are the operator's own; before this the tour's
    // Day 1 was illustrated with a Fes tannery, because the gallery held no
    // images of the northern stops at all.
    heroImage: "/gallery/rabat-mausoleum-mohammed-v-columns.jpg",
    gallery: [
      "/gallery/rabat-hassan-tower-columns.jpg",
      "/gallery/volubilis-basilica-arches.jpg",
      "/gallery/volubilis-arch-of-caracalla-inscription.jpg",
      "/gallery/destinations-fes.jpg",
      "/gallery/blog-hero-sahara-dunes-golden.jpg",
      "/gallery/blog-todra-gorge-guide.jpg",
      "/gallery/ait-ben-haddou-kasbah-wide.jpg",
    ],
    shortDescription:
      "North to south across Morocco in five days: Rabat, Roman Volubilis, Meknes, two nights in Fes, the Erg Chebbi dunes, and the gorges home to Marrakech.",
    description:
      "One journey the length of the country, starting where most people land and finishing where most people want to be. You cross from the Atlantic to the Sahara and back into the High Atlas, taking in three imperial cities, the best-preserved Roman site in Morocco, a full guided day inside the Fes medina, a night in the Erg Chebbi dunes, and the gorge road through Todra and Dades. Private vehicle and driver-guide throughout, so the pace is yours.",
    highlights: [
      "Hassan Tower and the Kasbah of the Udayas in Rabat",
      "Volubilis — Roman mosaics still in the ground where they were laid",
      "Bab Mansour and the imperial granaries at Meknes",
      "A full guided day in the Fes medina, one of the world's largest car-free urban areas",
      "Camel trek into the Erg Chebbi dunes and a night at a desert camp",
      "Todra Gorge and the Dades valley",
      "Aït Ben Haddou and the Atlas film studios at Ouarzazate",
    ],
    includes: [
      "Private air-conditioned vehicle for your group throughout",
      "English or French speaking driver-guide, all five days",
      "Licensed local guide for the full Fes city day",
      "4 nights accommodation: riad in Fes (2 nights), desert camp, Dades hotel",
      "Dinner and breakfast at the desert camp",
      "Breakfast daily",
      "Camel trek at Erg Chebbi at sunset and sunrise",
      "All fuel, tolls and parking",
    ],
    excludes: [
      "Lunches",
      "Return transfer Marrakech to Casablanca (available as an extra)",
      "Monument and site entry fees",
      "Drinks, personal expenses and tips",
      "Travel insurance",
    ],
    itinerary: [
      {
        day: 1,
        driving: "≈6 h",
        distance: "≈370 km",
        stay: "Riad in the Fes medina",
        meals: "Breakfast at the riad on arrival day is not included; dinner optional",
        title: "Casablanca → Rabat → Volubilis → Meknes → Fes",
        description:
          "Collection from your Casablanca hotel or the airport. North along the coast to Rabat for the Hassan Tower and the Kasbah of the Udayas above the river mouth. Inland to Volubilis, the Roman city whose floor mosaics are still in place under the open sky, then Meknes for Bab Mansour and Moulay Ismail's imperial granaries. Arrive Fes in the evening; night in a riad inside the medina.",
        stop: { name: "Fes", lat: 34.034653, lng: -5.016193 },
      },
      {
        day: 2,
        driving: "—",
        distance: "On foot",
        stay: "Riad in the Fes medina",
        meals: "Breakfast",
        title: "Fes — a full guided day in the medina",
        description:
          "A licensed Fes guide for the whole day, which the medina genuinely requires: Fes el-Bali has around nine thousand lanes and no vehicles. The Chouara tanneries, the Al-Attarine and Bou Inania madrasas, the Al-Qarawiyyin — founded in 859 and the oldest continuously operating university in the world — the souks by trade, and the potters' quarter. Second night in the same riad, so nothing is packed and unpacked.",
        stop: { name: "Fes medina", lat: 34.0653, lng: -4.9734 },
      },
      {
        day: 3,
        driving: "≈7 h 30",
        distance: "≈460 km",
        stay: "Desert camp, Erg Chebbi",
        meals: "Breakfast, dinner at camp",
        title: "Fes → Ifrane → Midelt → Erfoud → Erg Chebbi",
        description:
          "The long day, broken into stages. Up through the cedar forests of the Middle Atlas to Ifrane, an alpine-looking town of pitched roofs at 1,665 m, with Barbary macaques in the cedars beyond it. Down through Midelt and the Ziz valley — a canyon of date palms that runs for kilometres — to Errachidia and Erfoud. Camel trek into the Erg Chebbi dunes at sunset, dinner and Berber music at camp.",
        stop: { name: "Erg Chebbi, Merzouga", lat: 31.138236, lng: -3.970775 },
      },
      {
        day: 4,
        driving: "≈4 h 30",
        distance: "≈300 km",
        stay: "Hotel in the Dades valley",
        meals: "Breakfast, dinner",
        title: "Erg Chebbi → Merzouga → Todra Gorge → Dades",
        description:
          "Sunrise over the dunes and the camel ride back for breakfast. West along the old caravan road through Tinghir to the Todra Gorge, where the walls close to ten metres and rise three hundred. On to the Dades valley for the night, beneath the rock formations locals call the monkey fingers.",
        stop: { name: "Dades Gorges", lat: 31.51, lng: -5.9424 },
      },
      {
        day: 5,
        driving: "≈5 h 30",
        distance: "≈330 km",
        stay: "—",
        meals: "Breakfast",
        title: "Dades → Kalaat M'Gouna → Ouarzazate → Aït Ben Haddou → Marrakech",
        description:
          "Through Kalaat M'Gouna, the rose-growing town where the valley's damask roses are distilled, to Ouarzazate and the Atlas Film Studios. Lunch at Aït Ben Haddou, the UNESCO ksar that has stood in for half the ancient world on screen, then over the Tizi n'Tichka pass (2,260 m) into Marrakech in the late afternoon.",
        stop: { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
      },
    ],
    brief: [
      "This tour is built for travellers who land in Casablanca and want to finish in Marrakech having seen the north, the Sahara and the High Atlas on the way. It runs one way, about 1,450 km over five days, and never drives the same road twice. Five of its stops are UNESCO World Heritage sites: Rabat (listed in 2012), Volubilis (1997), Meknes (1996), the medina of Fes (1981) and Aït Ben Haddou (1987).",
      "The road climbs and drops more than the map suggests. You start on the Atlantic at sea level, cross the cedar forests of the Middle Atlas at Ifrane (1,665 m), follow the Ziz valley down to Erg Chebbi, where the dunes rise up to about 150 m from a desert floor at about 700 m, and come home over the Tizi n'Tichka pass at 2,260 m. The longest drive, about 460 km on day three, comes straight after the day on foot in Fes, and two nights in the same Fes riad mean you only change beds three times.",
      "The Fes day is led by a licensed local guide, and three things are worth knowing in advance. The Al-Qarawiyyin, founded in 859, is a working mosque, so non-Muslims see it through its doorways; the prayer hall is open to Muslims only. The Bou Inania and Al-Attarine madrasas are open to visitors, and the Chouara tanneries are seen from the terraces of the leather shops around them. Site entry fees are not included, so budget for the madrasas and for Volubilis.",
      "Because the tour is private, the price is per person and set by the size of your group: €1,380 for one traveller, €825 each for two, €653 for three, €592 for four, €535 for five and €470 each from six people up, for groups of up to 12. Collection is from your Casablanca hotel or Mohammed V airport, and the tour ends in Marrakech. A transfer back to Casablanca, about 240 km by motorway, can be added.",
    ],
    faq: [
      {
        q: "Does this tour start in Casablanca and finish in Marrakech?",
        a: "Yes. We collect you in Casablanca — your hotel or the airport, whichever suits — and the tour ends in Marrakech on day five. It is designed as a one-way journey across the country rather than a loop, which is what lets you see the north, the Sahara and the High Atlas without covering the same road twice.",
      },
      {
        q: "Can you take us back to Casablanca at the end?",
        a: "Yes, as an extra rather than as part of the tour. It is about 240 km of motorway from Marrakech, roughly three hours, and we will quote it with your booking. Many travellers instead fly out of Marrakech or take the train, which runs to Casablanca in around three hours and is comfortable and inexpensive.",
      },
      {
        q: "How long are the driving days?",
        a: "Day one is about six hours spread across three stops, day two has no driving at all, day three is the longest at around seven and a half hours broken by Ifrane and the Ziz valley, day four is about four and a half, and day five about five and a half. The full-day stop in Fes sits deliberately between the two longest days.",
      },
      {
        q: "Why do we need a local guide in Fes?",
        a: "Because Fes el-Bali has roughly nine thousand lanes, no vehicles, and no logic that reveals itself in an afternoon. A licensed Fes guide is included for the full day: they get you into the madrasas and the tanneries, explain what you are looking at, and end the constant negotiation that a visitor walking alone attracts. It is the single biggest difference between a good day in Fes and a frustrating one.",
      },
      {
        q: "What is the desert camp like?",
        a: "You reach it by camel at sunset, and it is a private tent for your group with dinner, breakfast and Berber music at the fire. On this private tour the tent also has its own bathroom, with a toilet and a hot shower. Our [desert camp guide](/en/blog/morocco-desert-camp-what-its-really-like) covers the tents, the bathrooms and the food in detail.",
      },
      {
        q: "Is this better than starting in Marrakech?",
        a: "It depends where you land. If you fly into Casablanca — as most long-haul arrivals do — this saves you the journey south before your holiday starts. If you are already in Marrakech, our [3-day Marrakech to Fes tour](/en/tours/marrakech-to-fes-3day) covers the same ground in the opposite direction.",
      },
    ],
    meetingPoint: { lat: 33.5731, lng: -7.5898, name: "Casablanca — your hotel or Mohammed V airport" },
    seoTitle: "Casablanca to Marrakech — 5-Day Tour",
    seoDescription:
      "Private 5-day tour from Casablanca: Rabat, Volubilis, Meknes, two nights in Fes, the Erg Chebbi dunes and the gorges to Marrakech. From €470 pp for 6+.",
    featured: false,
  },
];

export function getTour(slug: string): Tour | undefined {
  return TOURS.find((t) => t.slug === slug);
}

export function getFeaturedTours(): Tour[] {
  return TOURS.filter((t) => t.featured);
}

export function getToursByCategory(category: Category): Tour[] {
  if (category === "day-tours") {
    return TOURS.filter((t) => t.category === "day-tours" || t.isDayTour);
  }
  return TOURS.filter((t) => t.category === category);
}

export type DurationBucket = "day" | "short" | "long";

/**
 * Day count for filtering/bucketing, derived from `itinerary.length` rather
 * than parsing the free-text `duration` string — `duration` is translated
 * per-locale ("4 days" / "4 Tage" / "4 jours"), but `itinerary` always has
 * exactly one entry per day (a half-day tour has a single `day: 1` entry),
 * so this stays correct in every language without locale-specific parsing.
 */
export function durationDays(tour: Tour): number {
  return tour.itinerary.length || 1;
}

/** Bucket a tour into the listing's duration filter groups. */
export function durationBucket(tour: Tour): DurationBucket {
  const days = durationDays(tour);
  if (days <= 1) return "day";
  if (days <= 3) return "short";
  return "long";
}

export const CATEGORIES: {
  id: Category;
  label: string;
  icon: string;
  description: string;
  heroImage: string;
}[] = [
  {
    id: "trekking",
    label: "Trekking",
    icon: "⛰️",
    description: "Multi-day high-altitude treks through Morocco's most dramatic mountain terrain.",
    heroImage: "/gallery/category-hero-atlas-ridge.jpg",
  },
  {
    id: "desert",
    label: "Desert Tours",
    icon: "🏜️",
    description: "Sahara camel treks, desert camps, and Morocco's most iconic golden dune landscapes.",
    heroImage: "/gallery/category-hero-medina-doorway.jpg",
  },
  {
    id: "day-tours",
    label: "Day Tours",
    icon: "🌄",
    description: "Single-day escapes from Marrakech and Agadir: waterfalls, valleys, coastline. Back by evening.",
    heroImage: "/gallery/blog-paradise-valley-agadir-complete-guide.jpg",
  },
  {
    id: "cultural",
    label: "Cultural Tours",
    icon: "🕌",
    description: "Medinas, ksour, and souks, walked with guides who grew up in them.",
    heroImage: "/gallery/categories-cultural.jpg",
  },
];

/** Tour count per category.
 *
 *  Deliberately written as literals rather than derived from TOURS. A value
 *  computed from the array (TOURS.filter(...).length) keeps a live reference to
 *  it, so any client component importing the count would pull the entire ~2,200
 *  line catalogue — itineraries, SEO prose, galleries — into the browser bundle
 *  just to render four integers.
 *
 *  `tourCountsMatchCatalogue` in __tests__/lib/tours.test.ts fails if these
 *  drift from the real catalogue, so they cannot silently go stale. */
export const TOUR_COUNT_BY_CATEGORY: Partial<Record<Category, number>> = {
  trekking: 13,
  desert: 14,
  cultural: 10,
  "day-tours": 11,
  // "hiking" is declared in Category but has no tours and no CATEGORIES entry.
};

/**
 * Per-person price tiers for a tour, largest groups cheapest. Uses the tour's
 * own `groupPricing` when set; otherwise derives tiers from the base `price`.
 *
 * WHY THE CURVE IS SHAPED THIS WAY
 * The dominant cost on a private multi-day tour is the vehicle and the
 * driver-guide, and that cost is fixed however many seats are filled. Moroccan
 * operators price accordingly: they quote per vehicle and divide by headcount.
 * Three published tier tables from marrakech-desert-trips.com (3-day Merzouga,
 * 4-day Merzouga, 4-day Marrakech-Fes) follow near-identical curves — 2 people
 * pay ~56% of the solo rate, 4 pay ~43%, 6 pay ~36%. Fitting a line through
 * their totals gives roughly EUR 585 fixed + EUR 172 per head.
 *
 * We do NOT copy that depth. Their solo price (EUR 790) is above our entire
 * solo price (EUR 320), so the same split would price us near or below cost.
 * What transfers is the SHAPE, not the numbers: steep from 1 to 2, flattening
 * after 4.
 *
 * DURATION DECIDES THE DEPTH
 * A multi-day tour carries a large fixed cost (vehicle, fuel, driver-guide for
 * several days), so spreading it across a full car is a real saving and a deep
 * curve is honest. A one-day walking or city tour is mostly per-head — the
 * guide's fee barely shrinks per person — so the same discount would sell below
 * cost. Applying one curve to both took a EUR 35 private day tour down to
 * EUR 22 per person at six, which is not a saving, it is a loss.
 *
 *   multi-day  100 / 93 / 88 / 84 / 81 / 79%   (21% off at six)
 *   single-day 100 / 96 / 94 / 92 / 91 / 90%   (10% off at six)
 *
 * WHY NOT DEEPER
 * Modelling the cost from published Moroccan rates — 4x4 with driver at
 * EUR 150-300/day, desert camp 400-1,200 MAD pp, Dades hotel 150-300 MAD pp —
 * puts a 3-day departure at roughly EUR 270 fixed + EUR 51 per head at the
 * lean end. On that basis a EUR 320 solo booking makes about nothing, and the
 * profit on a booking is carried almost entirely by travellers 2 and up.
 *
 * Matching the market's 36%-off-at-six curve would cut profit per booking by
 * roughly a third, which only pays for itself if it wins 47-71% MORE bookings.
 * That is a large bet on price sensitivity nobody here has measured yet. This
 * curve keeps ~84% of the profit of a flat curve while still undercutting the
 * published competitor table at every group size. Revisit once the enquiry
 * sheet shows how group size actually distributes — see docs/PRICING.md.
 *
 * SHARED tours are excluded entirely: a seat on a shared departure costs the
 * same whether one or six people book it, so there is no fixed cost to spread
 * and a group discount would just be lost margin.
 *
 * NOT rounded to a 5-euro step: the multiplied figure is rounded to the whole
 * euro here, and other currencies are converted and rounded at display, in
 * formatPrice().
 *
 * The multipliers are the one number to revisit once real booking data is in:
 * see docs/PRICING.md.
 */
export function groupPriceTiers(tour: PricedTour): { minPeople: number; price: number }[] {
  // A tour with a booking minimum must not advertise smaller groups. Applied
  // to every branch below, so explicit and derived ladders behave the same.
  const floor = (tiers: { minPeople: number; price: number }[]) => {
    const min = tour.minPeople ?? 1;
    if (min <= 1) return tiers;
    const kept = tiers.filter((t) => t.minPeople >= min);
    // Re-base the first surviving tier to the minimum itself, so a tour whose
    // ladder jumps (say 1, 2, 4, 6) with a minimum of 3 still opens at 3
    // rather than silently starting at 4.
    const below = [...tiers].reverse().find((t) => t.minPeople <= min);
    return kept.length && kept[0].minPeople === min
      ? kept
      : [{ minPeople: min, price: (below ?? tiers[0]).price }, ...kept];
  };

  if (tour.groupPricing?.length) return floor(tour.groupPricing);
  // Shared departures are sold per seat — no vehicle cost to divide.
  if (tour.tourType === "shared") return floor([{ minPeople: 1, price: tour.price }]);

  // Day count comes from the itinerary when the caller has one (a full Tour),
  // and from the precomputed field when it does not (a card, which
  // deliberately does not carry the itinerary across the client boundary).
  //
  // The `?? 1` fallback alone was WRONG and group-pricing.test.ts caught it:
  // its synthetic tours have no groupPricing, so they reach this branch, and
  // defaulting to 1 handed a 3-day tour the day-tour discount curve. A card
  // without itineraryDays would have been mispriced the same way.
  const multiDay = (tour.itineraryDays ?? tour.itinerary?.length ?? 1) >= 2;
  const m = multiDay
    ? [1, 0.93, 0.88, 0.84, 0.81, 0.79]
    : [1, 0.96, 0.94, 0.92, 0.91, 0.9];

  return floor(
    m.map((mult, i) => ({
      minPeople: i + 1,
      price: Math.round(tour.price * mult),
    })),
  );
}

/** The cheapest per-person price and the group size that unlocks it.
 *
 *  Listing cards used to show `tour.price`, which is the SOLO rate — the most
 *  expensive per-person figure a tour has. On the 8-day camel trek that meant
 *  advertising EUR1,800 when a group of five pays EUR695, so the headline number
 *  scared people off before they reached the tier table. Cards now lead with
 *  the lowest rate and say what group size it needs, which is both the more
 *  attractive number and the honest one.
 *
 *  `minPeople` is 1 when a tour has no group discount, so callers can tell
 *  whether a qualifier is needed at all. */
export function lowestGroupPrice(tour: PricedTour): { price: number; minPeople: number } {
  const tiers = groupPriceTiers(tour);
  let best = tiers[0];
  for (const t of tiers) {
    if (t.price < best.price) best = t;
  }
  return { price: best.price, minPeople: best.minPeople };
}

/** The per-person price for a given group size, from the applicable tier. */
export function perPersonPrice(tour: Tour, people: number): number {
  const tiers = groupPriceTiers(tour);
  let price = tiers[0].price;
  for (const t of tiers) {
    if (people >= t.minPeople) price = t.price;
  }
  return price;
}

// Difficulty badges as one cold-palette family: indigo-wash → saffron-wash →
// terracotta-tint → deep terracotta. Structural tints on plaster, AA text.
export const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  easy: "bg-[#E3E7F0] text-[#2B3A67]",
  moderate: "bg-[#F6EADB] text-[#8A5312]",
  challenging: "bg-[#F1DDD4] text-[#9A3A22]",
  expert: "bg-[#EAD0C6] text-[#7E2E1A]",
};

/**
 * THE SUBSET OF A TOUR THAT A CARD ACTUALLY RENDERS.
 *
 * TourCard is a client component ("use client"), so every prop it receives is
 * serialised into the React Flight payload embedded in the HTML. It was being
 * handed the WHOLE `Tour` object — itinerary, faq, includes, excludes, brief,
 * gallery, full description, seoDescription, relatedPosts — to render a card
 * that shows a title, an image, a price and three highlight bullets.
 *
 * Measured on the homepage (six featured tours): 26.0 KB serialised, of which
 * 3.9 KB is used. 22.1 KB of dead weight per locale, 132.5 KB across all six,
 * and TourCard also renders on the listing, category, destination, guide and
 * related-tours pages.
 *
 * Nothing catches this: the extra fields are valid, they typecheck, the page
 * renders identically, and the only symptom is a heavier document. It is
 * invisible in every check except a byte count.
 *
 * `Tour` is assignable to this, so call sites pass tours unchanged — the type
 * narrows what CROSSES the boundary, which is what costs bytes. Widen it only
 * for a field the card genuinely displays, and prefer rendering on the server.
 */
export type TourCardData = Pick<
  Tour,
  | "id"
  | "slug"
  | "title"
  | "category"
  | "origin"
  | "difficulty"
  | "duration"
  | "groupSize"
  | "tourType"
  | "heroImage"
  | "highlights"
  | "price"
  | "priceMax"
  | "shortDescription"
  // Not displayed directly: groupPriceTiers() reads these to compute the
  // "from EUR X / person for N+" line, so omitting them would quote the solo
  // rate on every card — the exact bug lowestGroupPrice() exists to prevent.
  | "groupPricing"
  | "minPeople"
  // The URL segment in the card's locale. Linking the English slug from a
  // /de/ page cost every click a 308 hop to the localised address.
  | "localizedSlug"
>;

/** Strips a full Tour down to what a card serialises. Server-side only. */
export function toCardData(tour: Tour): TourCardData {
  return {
    id: tour.id,
    slug: tour.slug,
    title: tour.title,
    category: tour.category,
    origin: tour.origin,
    difficulty: tour.difficulty,
    duration: tour.duration,
    groupSize: tour.groupSize,
    tourType: tour.tourType,
    heroImage: tour.heroImage,
    highlights: tour.highlights,
    price: tour.price,
    priceMax: tour.priceMax,
    shortDescription: tour.shortDescription,
    groupPricing: tour.groupPricing,
    minPeople: tour.minPeople,
    localizedSlug: tour.localizedSlug,
  };
}

/**
 * The fields the price-ladder helpers actually read.
 *
 * groupPriceTiers() and lowestGroupPrice() took a full `Tour`, which forced
 * every caller holding a card-sized object to carry the whole record just to
 * compute a price. They only ever touch these three, so the narrower type lets
 * TourCardData use them without widening it back out.
 */
export type PricedTour = Pick<Tour, "price" | "tourType"> &
  Partial<Pick<Tour, "groupPricing" | "minPeople" | "priceMax" | "itinerary">> & {
    /**
     * Day count, for the DERIVED ladder only.
     *
     * groupPriceTiers() called durationDays(tour), which reads
     * `tour.itinerary.length` — so typing this as the full Tour dragged every
     * itinerary day back across the client boundary, defeating the point of
     * TourCardData. The number is passed instead of the array it came from.
     *
     * Verified 2026-09-19: 0 of 48 tours currently reach the derived branch —
     * every one has explicit groupPricing or is `shared`. It is still handled
     * rather than assumed away, because the next tour added is the one nobody
     * checks, and a missing value here would silently quote the solo rate.
     */
    itineraryDays?: number;
  };

/**
 * A card plus the one derived value the listing filters on.
 *
 * ToursClient is a client component that filters 48 tours by duration bucket,
 * and durationBucket() reads `tour.itinerary.length`. Passing full `Tour`
 * objects so the browser could count itinerary days serialised every
 * itinerary, FAQ and includes list on the site into /tours — to compute one of
 * three string values per tour.
 *
 * The bucket is computed on the server and passed as a field instead.
 */
export type TourListItem = TourCardData & {
  durationBucket: DurationBucket;
  itineraryDays: number;
};

export function toListItem(tour: Tour): TourListItem {
  return {
    ...toCardData(tour),
    durationBucket: durationBucket(tour),
    itineraryDays: tour.itinerary.length || 1,
  };
}
