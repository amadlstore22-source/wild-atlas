import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TOURS, perPersonPrice, groupPriceTiers } from "@/lib/tours";
import { groupDeposit, DEPOSIT_PERCENT, FLAT_DEPOSIT_SLUGS } from "@/lib/deposit";
import { enquiryTourInfo } from "@/lib/enquiry-tour";

/**
 * The booking box on every tour page showed `tour.depositAmount` as "the
 * deposit", and that number is 20% of the SOLO price. It never moved with the
 * group size. The office invoices 20% of the group's total, so the page and
 * the invoice disagreed for every booking of two or more:
 *
 *   private 3-day Merzouga, 2 people: page "Deposit €138", invoice €152
 *   (a client, Dec 2026, worked out 20% of €760 himself and asked which was right);
 *   same tour, 4 people: page €138, real deposit €236.
 *
 * The WhatsApp "send me a payment link" message quoted the same wrong figure,
 * and a configured PayPal button would have charged it. Nothing caught it: the
 * number is valid TypeScript, the page builds, and the existing deposit tests
 * check the stored solo figure, which was correct. Card deposits are being
 * planned on top of this figure, so it has to be the group's deposit.
 *
 * Assertions are catalogue-wide and over every bookable group size, not on
 * the tour that surfaced it.
 */

const SIZES = Array.from({ length: 16 }, (_, i) => i + 1);

function bookableSizes(t: (typeof TOURS)[number]) {
  const min = groupPriceTiers(t)[0]?.minPeople ?? 1;
  return SIZES.filter((n) => n >= min);
}

describe("deposit for the selected group", () => {
  it("is 20% of the group's total, to the nearest euro, on every tour and group size", () => {
    const off: string[] = [];
    for (const t of TOURS) {
      if (FLAT_DEPOSIT_SLUGS.has(t.slug)) continue;
      for (const n of bookableSizes(t)) {
        const total = perPersonPrice(t, n) * n;
        const dep = groupDeposit(t, n);
        if (!Number.isInteger(dep) || Math.abs(dep - (total * DEPOSIT_PERCENT) / 100) > 0.5) {
          off.push(`${t.slug} x${n}: total €${total}, deposit shown €${dep}`);
        }
      }
    }
    expect(
      off,
      `The deposit must be ${DEPOSIT_PERCENT}% of what this group pays (lib/deposit.ts),\n` +
        `the figure the invoice will carry. Off:\n  ${off.join("\n  ")}`,
    ).toEqual([]);
  });

  it("matches the invoice in the case that exposed it (private 3-day, 2 people: €152)", () => {
    const t = TOURS.find((x) => x.slug === "sahara-3day-marrakech")!;
    expect(perPersonPrice(t, 2) * 2, "test premise: the 2-person total").toBe(760);
    expect(groupDeposit(t, 2)).toBe(152);
  });

  it("equals the stored solo deposit for one traveller, so the Terms tests still describe it", () => {
    const off = TOURS.filter((t) => bookableSizes(t)[0] === 1 && Math.abs(groupDeposit(t, 1) - t.depositAmount) > 1)
      .map((t) => `${t.slug}: solo deposit ${groupDeposit(t, 1)} vs stored ${t.depositAmount}`);
    expect(off, `A solo booking should show the stored depositAmount:\n  ${off.join("\n  ")}`).toEqual([]);
  });

  it("keeps owner-set flat deposits as they are", () => {
    for (const slug of FLAT_DEPOSIT_SLUGS) {
      const t = TOURS.find((x) => x.slug === slug);
      expect(t, `${slug} is listed as a flat deposit but no such tour exists`).toBeTruthy();
      for (const n of [1, 2, 5]) expect(groupDeposit(t!, n)).toBe(t!.depositAmount);
    }
  });

  it("is what the booking box renders, never the stored solo figure", () => {
    const src = readFileSync(join(process.cwd(), "components/tours/BookingSidebar.tsx"), "utf8");
    const solo = src.match(/(format|priceIn)\(tour\.depositAmount/g) ?? [];
    expect(
      solo,
      "BookingSidebar shows or links tour.depositAmount (the SOLO deposit) again.\n" +
        "Use groupDeposit(tour, people) from lib/deposit.ts so groups see their real deposit.",
    ).toEqual([]);
  });

  it("is in the owner's enquiry email, so the reply quotes the figure the visitor saw", () => {
    const t = TOURS.find((x) => x.slug === "sahara-3day-marrakech")!;
    expect(enquiryTourInfo(t.title, 2).lines).toContain("Deposit shown on the page: €152");
  });
});
