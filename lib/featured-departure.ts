import { TOURS } from "@/lib/tours";

/**
 * One set departure announced across the site (owner, 2026-12-19: "make it as
 * a headline, in all the tour pages and blog pages in all languages").
 *
 * The 8 February 2027 departure of the 8-day Toubkal + Sahara trip was added
 * for a group of three who asked for that date. The owner wants every visitor
 * to see it, so other travellers can join them.
 *
 * Only the tour and the date live here. Whether the date is real and what a
 * seat costs are read from the tour's own `fixedDeparture`, so the strip can
 * never announce a date the booking box does not sell or a price it does not
 * charge (see __tests__/lib/featured-departure.test.ts).
 *
 * To announce another departure, change `date` (and `tourSlug` if needed).
 * To stop announcing, set FEATURED_DEPARTURE to null.
 */
export const FEATURED_DEPARTURE: { tourSlug: string; date: string } | null = {
  tourSlug: "morocco-highlights-toubkal-sahara-8day",
  date: "2027-02-08",
};

export interface FeaturedDeparture {
  tourSlug: string;
  date: string;
  /** EUR per seat, as the booking box charges it. */
  price: number;
  /** Seats per departure (capacity, not how many are left). */
  seats: number;
}

/**
 * The departure to announce, or null when there is none, when the tour no
 * longer sells that date, or once the date has arrived. `today` is ISO
 * yyyy-mm-dd; pages are prerendered, so the strip also hides itself in the
 * browser once the date passes (components/tours/DepartureBanner.tsx).
 */
export function featuredDeparture(today: string = new Date().toISOString().slice(0, 10)): FeaturedDeparture | null {
  if (!FEATURED_DEPARTURE) return null;
  const { tourSlug, date } = FEATURED_DEPARTURE;
  const tour = TOURS.find((t) => t.slug === tourSlug);
  if (!tour?.fixedDeparture?.dates.includes(date)) return null;
  if (today >= date) return null;
  return { tourSlug, date, price: tour.price, seats: tour.fixedDeparture.seatsTotal };
}
