import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * The AI SEO audit of 16 December 2026 found GA4 could not answer the one
 * question the owner asked: does ChatGPT traffic produce enquiries?
 *
 * - Leads were custom events (enquiry_submit, contact_submit,
 *   event_enquiry_submit) named by English tour title, with no language. GA4's
 *   lead reports stayed empty, and a German enquiry looked like an English one.
 * - Pressing the deposit button sent conversion_deposit WITH the deposit as a
 *   euro value, so a click that never became a payment was counted as revenue
 *   and fed to Google Ads as one.
 * - Email clicks were not tracked at all.
 *
 * Nothing in the build catches any of this: every version is valid code and
 * the events still fire. These tests pin the rules:
 *   1. a sent form fires generate_lead, with no value;
 *   2. a deposit click fires begin_checkout, with no value;
 *   3. no event ever carries an email address, phone number or person's name.
 * If a test fails, fix the call site, not the test: revenue only comes from a
 * confirmed deposit (docs in wild-atlas-research/ai-seo/GA4_TRACKING_SETUP.md).
 */

type Call = [string, string, Record<string, unknown>?];

async function loadAnalytics() {
  vi.resetModules();
  process.env.NEXT_PUBLIC_GA_ID = "G-TEST";
  const legal = await import("@/lib/legal-version");
  localStorage.setItem("met-cookie-consent", "all");
  localStorage.setItem(legal.LEGAL_VERSION_KEY, legal.LEGAL_VERSION);
  const calls: Call[] = [];
  window.gtag = ((...args: unknown[]) => calls.push(args as Call)) as Window["gtag"];
  const mod = await import("@/lib/analytics");
  return { mod, calls };
}

describe("GA4 events", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    window.history.pushState({}, "", "/de/tours/erg-chegaga-3-tage-agadir");
  });

  it("a sent form is a generate_lead with tour and language context, and no value", async () => {
    document.body.innerHTML = '<span hidden data-tour-slug="erg-chegaga-3day-agadir" data-tour-category="desert" data-tour-type="private"></span>';
    const { mod, calls } = await loadAnalytics();
    mod.trackLead("tour_booking");
    const lead = calls.find((c) => c[1] === "generate_lead");
    expect(lead, "trackLead must fire generate_lead").toBeTruthy();
    expect(lead![2]).toMatchObject({
      form_type: "tour_booking",
      language: "de",
      page_type: "tours",
      tour_slug: "erg-chegaga-3day-agadir",
      tour_category: "desert",
      booking_type: "private",
    });
    for (const c of calls) expect(c[2]?.value, `${c[1]} must not carry a value`).toBeUndefined();
  });

  it("a deposit click is begin_checkout and is never counted as revenue", async () => {
    const { mod, calls } = await loadAnalytics();
    mod.trackDepositClick("paypal");
    expect(calls.some((c) => c[1] === "begin_checkout")).toBe(true);
    for (const c of calls) expect(c[2]?.value, `${c[1]} must not carry a value`).toBeUndefined();
  });

  it("contact clicks name the channel and where the link sits", async () => {
    const { mod, calls } = await loadAnalytics();
    mod.trackContactClick("whatsapp", "float");
    mod.trackContactClick("email", "footer");
    expect(calls.find((c) => c[1] === "whatsapp_click")?.[2]).toMatchObject({ location: "float", language: "de" });
    expect(calls.find((c) => c[1] === "email_click")?.[2]).toMatchObject({ location: "footer" });
  });

  it("personal data never reaches GA4, whatever the key", async () => {
    const { mod } = await loadAnalytics();
    const clean = mod.sanitizeParams({
      email: "guest@example.com",
      name: "Krishna",
      phone: "+49 176 72940299",
      message: "hello",
      note: "write to me at someone@example.org",
      contact: "+212 663 277 079",
      tour_name: "3-Day Sahara Tour",
      people: 6,
    });
    expect(clean).toEqual({ tour_name: "3-Day Sahara Tour", people: 6 });
  });

  it("no call site passes form fields to track()", () => {
    // Static guard on the source: the runtime filter above is the backstop, not the plan.
    const root = join(__dirname, "..", "..");
    const files: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(f)) files.push(p);
      }
    };
    walk(join(root, "components"));
    walk(join(root, "app"));
    const bad: string[] = [];
    for (const f of files) {
      const s = readFileSync(f, "utf8");
      for (const m of s.matchAll(/track\(\s*"[a-z_]+"\s*,\s*\{([^}]*)\}/g)) {
        if (/\b(name|email|phone|message|details)\s*[:,}]/.test(m[1])) bad.push(`${f.replace(root, "")}: ${m[0].slice(0, 100)}`);
      }
    }
    expect(bad, "These track() calls pass personal data to GA4. Remove the field:\n  " + bad.join("\n  ")).toEqual([]);
  });
});
