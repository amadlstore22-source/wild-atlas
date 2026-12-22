import { perPersonPrice, type Tour } from "@/lib/tours";

/**
 * The deposit for a GROUP, in whole euros.
 *
 * The Terms say the deposit is "normally 20% of the tour price", and the
 * office invoices 20% of the group's total (a real group of 4: EUR 1,384 ->
 * EUR 276.80). `tour.depositAmount` is 20% of the SOLO price only, and the
 * booking box showed that one number whatever the group size, so a couple on
 * the private 3-day saw "Deposit EUR 138" while their invoice said EUR 152,
 * and a group of four saw EUR 138 against a real EUR 236.
 *
 * Rounded to the nearest euro, the rule the owner set for deposits on
 * 2026-10-16 (Agafay: 20% of 186 = 37.2 -> 37). An invoice may carry the
 * exact cents; the page never differs from it by more than 50 cents.
 */
export const DEPOSIT_PERCENT = 20;

/** Deposits the owner fixed by hand, kept as stored, not scaled by group. */
export const FLAT_DEPOSIT_SLUGS: ReadonlySet<string> = new Set([
  "marrakech-food-market-tour", // flat EUR 25, owner 2026-10-04
]);

export function groupDeposit(tour: Tour, people: number): number {
  if (FLAT_DEPOSIT_SLUGS.has(tour.slug)) return tour.depositAmount;
  const n = Math.max(1, Math.floor(people) || 1);
  // Integer euros throughout: per-person prices are whole euros, so the total
  // is exact and only the final percentage needs rounding.
  const total = perPersonPrice(tour, n) * n;
  return Math.round((total * DEPOSIT_PERCENT) / 100);
}
