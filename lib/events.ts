import { TOURS } from "./tours";

/**
 * Festival and seasonal departures.
 *
 * WHY THIS FILE IS SHAPED THIS WAY
 *
 * Most Moroccan festival dates are NOT fixed. Three different mechanisms move
 * them, and conflating them puts wrong dates on a booking page:
 *
 *   - `confirmed`  the organiser has published the date. Safe to state flatly.
 *   - `estimated`  the festival is tied to a harvest or a season and the
 *                  organiser has not announced yet. We show a WINDOW, never a
 *                  precise day, and the UI says the date is not yet confirmed.
 *   - `lunar`      Ramadan, Eid and the moussems follow the Hijri calendar and
 *                  in Morocco are fixed by the Ministry of Endowments' own moon
 *                  sighting. They can shift a day either way even the week
 *                  before, so we never present them as exact.
 *
 * This distinction is enforced by __tests__/lib/events.test.ts, which fails if
 * an `estimated` or `lunar` event carries a single-day date, or if a
 * `confirmed` event has no source URL.
 *
 * ALWAYS verify a date against `sourceUrl` — the organiser's own site — and
 * never against an aggregator or a search summary. Two things happened here
 * within a single day in Aug 2026 that between them make the point:
 *
 *   - Gnaoua: an aggregator gave "24-26 June 2027"; festival-gnaoua.net said
 *     25-27 June 2026. The aggregator was simply wrong.
 *   - Marrakech Marathon: an aggregator gave "31 Jan 2027, 37th edition" and
 *     was dismissed, because marrakechmarathon.com still showed 25 Jan 2026,
 *     36th edition. Hours later the official site rolled over to exactly the
 *     31 Jan 2027 / 37th the aggregator had claimed.
 *
 * So the rule is not "aggregators lie". It is that only the organiser's page
 * is authoritative AT THE MOMENT YOU READ IT, and that these entries go stale
 * on their own — re-check every `sourceUrl` before publishing a new season.
 */

export type DateConfidence = "confirmed" | "estimated" | "lunar";

export type EventRegion =
  | "marrakech"
  | "atlas-mountains"
  | "sahara-south"
  | "coast-atlantic"
  | "imperial-cities";

export interface TourEvent {
  slug: string;
  name: string;
  /** Short label for cards and chips, e.g. "Rose Festival". */
  shortName: string;
  region: EventRegion;
  /** ISO date (YYYY-MM-DD). For a window, the first day. */
  startDate: string;
  /** ISO date. Equal to startDate only when confidence is "confirmed". */
  endDate: string;
  confidence: DateConfidence;
  /**
   * Required whenever confidence is "confirmed" — the organiser's own page,
   * not an aggregator. Aggregators were wrong twice out of two when checked.
   */
  sourceUrl?: string;
  /** Shown verbatim when the date is not confirmed. */
  dateNote?: string;
  year: number;
  blurb: string;
  /** What actually happens, for people deciding whether to plan a trip round it. */
  description: string;
  /** Slugs from lib/tours.ts that we run against this event. */
  tourSlugs: string[];
  heroImage: string;
  /** Recommended booking lead time in weeks — festivals fill accommodation. */
  bookAheadWeeks: number;
  /**
   * Three to five concrete things this event gives a traveller that an ordinary
   * week does not. Specific and checkable — a named place, a named practice, a
   * number — never "unforgettable experience".
   *
   * The event page previously went straight from a prose description to a list
   * of tours, which asked the reader to work out for themselves why the date
   * mattered. These carry that argument.
   */
  highlights: string[];
  /**
   * The honest counterweight: what is genuinely harder, more crowded, more
   * expensive or more uncertain about travelling for this event.
   *
   * Deliberately not a disclaimer. A festival page that lists only upsides
   * reads like every OTA listing and is worth nothing to someone deciding
   * whether to reshape a trip around a date. Saying "the approach is a five-
   * hour mountain drive" is what makes the rest of the page credible — and it
   * is the same instinct as the confidence system above, applied to the
   * experience rather than the date.
   */
  considerations: string[];
  /**
   * Set departure dates (ISO), for events that are our OWN trips rather than
   * third-party festivals.
   *
   * A festival is one occurrence, so TourEvent carries a single
   * startDate/endDate. A set-departure trip is several, and collapsing five
   * eight-day departures into one seven-week range would read as a single long
   * event -- someone would arrive mid-window expecting to join one. When this
   * is present the UI lists each departure and startDate/endDate exist only to
   * span the season so the existing sort and expiry logic keep working.
   *
   * Never retype these: they are read from the tour's own `fixedDeparture`
   * block so the events page and the booking page cannot disagree.
   */
  departureDates?: string[];
  /**
   * Town the event takes place in, for the Event structured data's `location`.
   * Only needed on events that emit that markup (see eventSchemaFor).
   */
  city?: string;
  /**
   * Who actually hosts the event, for the Event structured data's `organizer`.
   * Never us on a third-party event, and only a name with a source next to it.
   */
  organizer?: { name: string; url?: string };
}

export const EVENTS: TourEvent[] = [
  {
    // OUR OWN DEPARTURE, not a third-party festival -- see `departureDates` on
    // TourEvent above for why this entry carries five dates instead of one
    // range, and why `confirmed` is honest here when we are the organiser.
    slug: "morocco-highlights-8day-departures",
    name: "8-Day Morocco Highlights: Toubkal Summit and Sahara Desert",
    shortName: "Toubkal + Sahara in 8 Days",
    region: "atlas-mountains",
    startDate: "2027-02-08",
    endDate: "2027-04-22",
    confidence: "confirmed",
    // We set these dates and sell seats against them, so the authoritative
    // page is our own -- which is precisely what the "cite the organiser"
    // rule asks for.
    sourceUrl: "https://marrakechecotours.com/en/tours/morocco-highlights-toubkal-sahara-8day",
    departureDates: ["2027-02-08", "2027-03-05", "2027-03-12", "2027-03-26", "2027-04-05", "2027-04-15"],
    year: 2027,
    blurb:
      "North Africa's highest summit and the dunes of Erg Chebbi in one trip, on six set departures of fourteen seats.",
    description:
      "Most people choose between the mountains and the desert. This trip does both in eight days: three days on Toubkal, at 4,167 m the highest point in North Africa, then south over the Tizi n'Tichka to a night in the Erg Chebbi dunes at Merzouga. It runs on set dates rather than on demand, which is what makes it a shared trip at a private trip's standard -- fourteen seats, one licensed mountain guide, and a fixed price per seat however few people book.",
    tourSlugs: ["morocco-highlights-toubkal-sahara-8day", "toubkal-summit-sahara-5day", "shared-merzouga-3day-marrakech"],
    // View from the Toubkal summit. The previous photo was a cropped torso and legs in the snow.
    heroImage: "/gallery/toubkal-summit-panorama-ridges.jpg",
    // 16 weeks, not the 12 this launched with, and not a festival's 40.
    //
    // The other entries here are FESTIVALS, where bookAheadWeeks answers "how
    // early does accommodation near the event sell out" -- Gnaoua is 40 because
    // Essaouira's riads fill most of a year ahead. This is our own trip and the
    // constraint is different: fourteen seats, and once they are gone the date
    // is gone whatever hotels do.
    //
    // Sized against the closest real comparators rather than a guess. Nepal
    // operators quote 6-8 weeks for a spring trek and roughly six months as
    // "almost always sufficient"; general tour booking windows have SHORTENED
    // to 15-25 days, but that figure is for day tours and activities, not for
    // a trip someone books international flights around. A March departure sold
    // by the seat needs the flight decision made before Christmas, so 16 weeks
    // (mid-November for the 5 March departure) is the honest number: late
    // enough not to nag in September, early enough that it is not advice given
    // after the fact.
    bookAheadWeeks: 16,
    highlights: [
      "Jbel Toubkal at 4,167 m -- the highest summit in North Africa",
      "A night in the Erg Chebbi dunes at Merzouga, reached by camel",
      "Six set departures between February and April 2027, fourteen seats each",
      "One licensed mountain guide for the whole eight days, not a different driver each leg",
      "A fixed price per seat: it does not rise because only three people booked",
    ],
    considerations: [
      "This is graded challenging. Toubkal is a long walk at altitude, not a technical climb, but summit day is eight to ten hours and starts before dawn.",
      "From February to early April there is snow on the summit ridge, and crampons and an ice axe are needed: they are not included, but can be rented in Imlil, and the ascent is a genuine winter one at that time of year.",
      "Set departures do not move. If the date does not suit you, the same ground is covered privately on our 5-day Toubkal and Sahara trip, on any date you choose.",
      "Fourteen seats is the cap, and the March departures are the ones that fill first.",
    ],
  },
  {
    slug: "gnaoua-world-music-festival-essaouira",
    name: "Gnaoua and World Music Festival, Essaouira",
    shortName: "Gnaoua Festival",
    city: "Essaouira",
    region: "coast-atlantic",
    // 28th edition, confirmed on festival-gnaoua.net on 2026-09-25: "See you
    // from June 24 to 26, 2027". It had sat at `estimated` (the whole of June)
    // since the 27th edition ended, while Search Console showed ~400
    // impressions a quarter for "festival gnaoua 2027" at position 5 and
    // almost no clicks: the searcher wanted the dates, and the snippet said
    // they were not out yet.
    startDate: "2027-06-24",
    endDate: "2027-06-26",
    confidence: "confirmed",
    sourceUrl: "https://www.festival-gnaoua.net/en/home/",
    // festival-gnaoua.net, checked 2026-10-17: "PRODUCED AND ORGANIZED BY"
    // A3 Communication (logo linking to a3communication.net); Yerma Gnaoua is
    // listed under "IN PARTNERSHIP WITH", not as organiser.
    organizer: { name: "A3 Communication", url: "https://a3communication.net" },
    dateNote:
      "Confirmed by the organisers: the 28th edition runs 24–26 June 2027. The 27th ran 25–27 June 2026.",
    year: 2027,
    blurb:
      "Three days of Gnaoua trance music on the Atlantic, in a walled town that empties of cars and fills with drums.",
    description:
      "Maalems — Gnaoua master musicians — play open stages across Essaouira, alongside jazz and world-music guests who improvise with them. The concerts are outdoors and the medina stays awake until dawn. The stages were ticketed in 2026 (the main stage cost 400–600 MAD a night), so check prices on the official site before you go. Accommodation in Essaouira sells out months ahead, so a day trip from Marrakech is often the more realistic way to see it.",
    tourSlugs: ["shared-essaouira-day-trip", "agadir-to-essaouira-day-trip"],
    // Essaouira harbour. Until 2026-10-06 this was a Jemaa el-Fna (Marrakech) photo.
    heroImage: "/gallery/destinations-essaouira.jpg",
    bookAheadWeeks: 40,
    highlights: [
      "Maalems — Gnaoua master musicians — on open stages across the medina",
      "Outdoor stages across town, from Moulay Hassan square to the beach",
      "Jazz and world-music guests improvising with Gnaoua groups on the same stage",
      "Essaouira closed to cars, so the walled town is walkable end to end",
      "The medina stays awake until dawn",
    ],
    considerations: [
      "Essaouira accommodation sells out months ahead — a day trip from Marrakech is often the only realistic way in.",
      "Crowds are heavy and the medina is loud all night; light sleepers should not stay inside the walls.",
      "Day trips from Marrakech on the festival dates fill early. Tell us which of the three days you want as soon as you know.",
    ],
  },
  {
    slug: "marrakech-international-marathon",
    name: "Marrakech International Marathon",
    shortName: "Marrakech Marathon",
    city: "Marrakech",
    region: "marrakech",
    // 37th edition, confirmed on the organiser's own site marathonmarrakech.ma
    // ("Sunday, January 31, 2027"; checked 2026-12-26) and earlier on
    // marrakechmarathon.com. A single-day range is correct here precisely
    // BECAUSE it is confirmed — the one-day rule in events.test.ts applies only
    // to unconfirmed events.
    startDate: "2027-01-31",
    endDate: "2027-01-31",
    confidence: "confirmed",
    sourceUrl: "https://marathonmarrakech.ma/",
    // The race is run by the Association Le Grand Atlas (AGA), led by its
    // director Mohamed Knidiri: Aujourd'hui le Maroc and Hespress, checked
    // 2026-10-17. marrakechmarathon.com is NOT the organiser: its footer says
    // it "is a trading name of Travel Gateway, the official Marathon partner".
    // Neither is marathon-marrakech.com (the Prêt à Partir travel agency).
    // marathonmarrakech.ma IS the association's site, checked 2026-12-26: it is
    // titled "Site Officiel", and its rules text reads "L'Association « Le Grand
    // Atlas », organisatrice de la course pédestre « Marathon International de
    // Marrakech »", at the Dar Talib, Daoudiate address. Search Console flagged
    // the missing organizer url on 2026-12-23.
    organizer: { name: "Association Le Grand Atlas", url: "https://marathonmarrakech.ma/" },
    year: 2027,
    blurb:
      "The 37th edition runs the ramparts and palm groves in the cool of a Marrakech January.",
    description:
      "A full and half marathon through the old city walls, the Palmeraie and the avenues of Gueliz, with around 15,000 runners. January is the coolest running month and also prime Toubkal winter-trekking season, so a race weekend pairs naturally with a couple of days in the Atlas either side.",
    tourSlugs: ["marrakech-medina-cultural-tour", "ourika-valley-day-hike"],
    heroImage: "/gallery/jemaa-el-fna-dusk-rooftop.jpg",
    bookAheadWeeks: 10,
    highlights: [
      "A route through the old city walls, the Palmeraie and the avenues of Gueliz",
      "Full and half marathon, around 15,000 runners",
      "January is the coolest running month of the Moroccan year",
      "The same weeks are prime Toubkal winter-trekking season, so a race weekend pairs with the Atlas",
    ],
    considerations: [
      "Marrakech hotels raise rates and fill for race weekend; book well before the New Year.",
      "Road closures reshape the city centre on race morning — transfers need to be planned around them.",
      "Pairing the race with a Toubkal trek means winter conditions on the mountain: crampons and an ice axe, not a summer walk.",
    ],
  },
  {
    slug: "rose-festival-kelaat-mgouna",
    name: "Rose Festival, Kelaat M'Gouna",
    shortName: "Rose Festival",
    region: "sahara-south",
    startDate: "2027-05-01",
    endDate: "2027-05-14",
    confidence: "estimated",
    dateNote:
      "The festival follows the rose harvest, so the organisers confirm dates only a few weeks ahead. It has fallen in the first two weeks of May every recent year — the 2026 edition ran 7–10 May.",
    year: 2027,
    blurb:
      "The Dades valley harvests its damask roses, and Kelaat M'Gouna throws a three-day party in the petals.",
    description:
      "The valley floor between Kelaat M'Gouna and Boumalne Dades grows damask roses for rose water and oil. When the harvest peaks the town holds a moussem: floats, Ait Atta dancing, a rose queen, and souks selling the season's distillate. It sits directly on the Marrakech-to-Sahara road, so a desert tour timed right passes through the harvest.",
    tourSlugs: ["shared-merzouga-3day-marrakech", "sahara-3day-marrakech"],
    heroImage: "/gallery/kasbah-palm-oasis-draa.jpg",
    bookAheadWeeks: 20,
    highlights: [
      "Damask rose harvest at its peak across the Dades valley floor",
      "A moussem with floats, Ait Atta dancing and the crowning of a rose queen",
      "Souks selling the season's rose water and oil, distilled locally",
      "Kelaat M'Gouna sits directly on the Marrakech-to-Sahara road, so a desert tour timed right passes straight through it",
    ],
    considerations: [
      "Dates are confirmed only a few weeks ahead because they follow the harvest, so a trip built around them carries real date risk.",
      "The town is small and fills completely for the moussem; most visitors stay in Boumalne Dades or pass through on a desert itinerary.",
      "The roses are a working crop. Harvest starts before dawn and the fields are picked out by mid-morning.",
    ],
  },
  {
    slug: "imilchil-marriage-moussem",
    name: "Imilchil Marriage Moussem",
    shortName: "Imilchil Moussem",
    region: "atlas-mountains",
    startDate: "2027-09-01",
    endDate: "2027-09-30",
    confidence: "estimated",
    dateNote:
      "Set by the Ait Haddidou community and tied to the late-summer herding calendar rather than a fixed date. It is usually held in September; the exact days are announced locally, often only weeks ahead.",
    year: 2027,
    blurb:
      "A High Atlas moussem where Ait Haddidou families gather to trade, celebrate and, by tradition, to betroth.",
    description:
      "Held on the plateau near Imilchil at around 2,200 m, the moussem is first a livestock and goods fair for the surrounding Ait Haddidou villages, and second the betrothal gathering it is famous for. It is remote — the approach is a long mountain drive — and it is a working community event rather than a show, which is exactly why it is worth the effort.",
    tourSlugs: ["atlas-mountains-3day-trek", "high-atlas-grand-traverse-15day"],
    heroImage: "/gallery/high-atlas-terraced-fields-sunrise.jpg",
    bookAheadWeeks: 10,
    highlights: [
      "A High Atlas plateau at around 2,200 m, well off the tourist circuit",
      "First a livestock and goods fair for the surrounding Ait Haddidou villages",
      "The betrothal gathering it is famous for, still run by the community",
      "A working community event rather than a performance staged for visitors",
    ],
    considerations: [
      "Remote: the approach is a long mountain drive on slow roads, and that journey is most of the commitment.",
      "The exact days are set locally and often announced only weeks ahead, so this is hard to book a flight around.",
      "Accommodation near Imilchil is basic and limited. Expect a gite or a village room, not a hotel.",
      "It is a community occasion, not a show. Photograph people only with their agreement.",
    ],
  },
  {
    slug: "ramadan-and-eid-al-fitr",
    name: "Ramadan and Eid al-Fitr",
    shortName: "Ramadan",
    region: "marrakech",
    startDate: "2027-02-08",
    endDate: "2027-03-10",
    confidence: "lunar",
    dateNote:
      "Morocco fixes Ramadan and Eid by local moon sighting through the Ministry of Endowments and Islamic Affairs, so the start and end can move by a day in either direction — sometimes announced only the evening before.",
    year: 2027,
    blurb:
      "The rhythm of the country changes: quiet days, and cities that come alive after sunset.",
    description:
      "Travel during Ramadan is entirely possible and can be the most memorable time to visit, but the day runs differently. Many restaurants close until sunset, museums and offices keep shorter hours, and the medina wakes properly after the iftar cannon. Trekking is unaffected — our guides plan food and water around it — and the Atlas villages break the fast together in a way visitors rarely get to see.",
    tourSlugs: ["marrakech-medina-cultural-tour", "toubkal-summit-2day-marrakech"],
    heroImage: "/gallery/berber-guesthouse-group-dinner.jpg",
    bookAheadWeeks: 6,
    highlights: [
      "The medina comes properly alive after the iftar cannon each evening",
      "Atlas villages break the fast together in a way visitors rarely get to see",
      "Trekking is unaffected — guides plan food and water around the fast",
      "Eid al-Fitr closes the month with the biggest celebration of the Moroccan year",
    ],
    considerations: [
      "Many restaurants stay closed until sunset, and museums and offices keep shorter hours.",
      "Daytime cities are quiet and slow; the energy arrives after dark, which suits some trips and not others.",
      "Start and end dates move with the local moon sighting and are sometimes announced only the evening before.",
      "Eid itself closes much of the country for two to three days, including transport and most shops.",
    ],
  },
  {
    slug: "almond-blossom-anti-atlas",
    name: "Almond Blossom Season, Anti-Atlas",
    shortName: "Almond Blossom",
    region: "sahara-south",
    startDate: "2027-02-01",
    endDate: "2027-03-15",
    confidence: "estimated",
    dateNote:
      "A season, not a date. Blossom timing shifts with winter rainfall and altitude — lower Anti-Atlas valleys turn first, higher villages up to three weeks later.",
    year: 2027,
    blurb:
      "The Anti-Atlas terraces turn white and pink for a few weeks before the heat arrives.",
    description:
      "Between the winter rains and the spring heat, the almond terraces around Tafraoute and the Ameln valley flower against pink granite. It is the best walking weather of the year in the Anti-Atlas — warm days, cold nights — and the quietest time on the trails. Tafraoute holds an almond blossom festival most years, though its dates are set locally.",
    tourSlugs: ["anti-atlas-trekking-agadir"],
    heroImage: "/gallery/high-atlas-terraced-fields-sunrise.jpg",
    bookAheadWeeks: 6,
    highlights: [
      "Almond terraces in flower against the pink granite of the Ameln valley",
      "The best walking weather of the Anti-Atlas year: warm days, cold nights",
      "The quietest season on the trails around Tafraoute",
      "Tafraoute holds an almond blossom festival most years",
    ],
    considerations: [
      "Blossom is a season, not a date. Timing shifts with winter rainfall, and a late year can miss it.",
      "Altitude staggers the display: lower valleys turn first, higher villages up to three weeks later.",
      "Nights are genuinely cold at altitude, and village accommodation is often unheated.",
      "The Tafraoute festival's dates are set locally and are not announced far ahead.",
    ],
  },
];

/** Events whose window has not yet closed, soonest first. */
export function upcomingEvents(now: Date = new Date()): TourEvent[] {
  const today = now.toISOString().slice(0, 10);
  return EVENTS.filter((e) => e.endDate >= today).sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
}

export function getEvent(slug: string): TourEvent | undefined {
  return EVENTS.find((e) => e.slug === slug);
}

/** Events that run one of the given tour's departures. */
export function eventsForTour(tourSlug: string): TourEvent[] {
  return EVENTS.filter((e) => e.tourSlugs.includes(tourSlug));
}

/** Resolve an event's tour slugs to real tours, dropping any that no longer exist. */
export function toursForEvent(event: TourEvent) {
  return event.tourSlugs
    .map((slug) => TOURS.find((t) => t.slug === slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
}

/**
 * The tours whose price heads an event ("Trips from …").
 *
 * For a festival that is every linked trip, so the cheapest way to see it
 * wins. For one of OUR set departures it is the departure trip alone: the
 * other linked tours are alternatives for people the dates do not suit. The
 * 8-day Highlights page showed "Trips from €120" — the shared 3-day desert
 * tour listed underneath — while the trip itself sells at €1,067 a seat (€889 before the owner's 2026-10-09 rise).
 */
export function priceToursForEvent(event: TourEvent) {
  const tours = toursForEvent(event);
  const dates = event.departureDates;
  if (!dates?.length) return tours;
  const own = tours.filter((t) => t.fixedDeparture?.dates.some((d) => dates.includes(d)));
  return own.length ? own : tours;
}
