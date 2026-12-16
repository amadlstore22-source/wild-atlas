// Lightweight, consent-aware analytics layer for Google Analytics 4 + Google
// Ads conversion tracking.
//
// Nothing here loads or fires unless BOTH are true:
//   1. NEXT_PUBLIC_GA_ID is set (the GA4 Measurement ID, e.g. "G-XXXXXXX").
//   2. The visitor has given "all" cookie consent (met-cookie-consent = "all").
//
// This keeps us GDPR / ePrivacy compliant for the EU markets the ads target —
// no tracking cookies before consent. The <GoogleAnalytics> component reads the
// same STORAGE_KEY the CookieBanner writes, and boots the moment consent flips.

import { currentConsent } from "./legal-version";

export const CONSENT_KEY = "met-cookie-consent";
// Broadcast on the window when consent changes, so analytics can boot without a
// page reload the instant someone clicks "Accept all".
export const CONSENT_EVENT = "met-consent-change";

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

/** Microsoft Clarity project ID. Public by design: it appears in every page's
 *  script tag. Loaded only after consent (components/ui/MicrosoftClarity.tsx). */
export const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID ?? "ypgh4zsj3o";

/**
 * Google Ads conversion ID ("AW-1234567890"), without any /LABEL suffix.
 *
 * gtag.js only routes a `send_to: "AW-xxx/LABEL"` event if that AW account has
 * been registered on the tag with its own gtag('config') call. Configuring GA4
 * alone is not enough — the event is accepted and silently dropped, which is
 * indistinguishable from working until you notice Ads reports zero conversions.
 * GoogleAnalytics.tsx emits the second config line when this is set.
 */
export const ADS_ID = process.env.NEXT_PUBLIC_ADS_CONVERSION_ID ?? "";

export function hasAnalyticsConsent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    // A choice made under an earlier version of the legal pages no longer
    // counts: analytics waits until the visitor accepts again (lib/legal-version.ts).
    return currentConsent(localStorage, CONSENT_KEY) === "all";
  } catch {
    return false;
  }
}

// Minimal gtag typing so we avoid `any` and keep tsc happy.
type GtagArgs =
  | ["js", Date]
  | ["config", string, Record<string, unknown>?]
  | ["event", string, Record<string, unknown>?]
  | ["consent", "default" | "update", Record<string, unknown>];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: GtagArgs) => void;
  }
}

/**
 * Fire a GA4 event. Safe to call anywhere — it no-ops on the server, when GA is
 * not configured, or before consent. Use for conversions and key interactions.
 *
 *   track("whatsapp_click", { location: "booking_sidebar", tour: "…" })
 */
export function track(event: string, params?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  if (!GA_ID || !hasAnalyticsConsent()) return;
  window.gtag?.("event", event, sanitizeParams({ ...pageContext(), ...params }));
}

/**
 * GA4 must never receive personal data (Google's terms forbid it, and the
 * privacy policy promises it). Events carry tour, page and language context
 * only. This is the last line of defence against a future call site passing a
 * form field through: keys that name personal data are dropped, and so is any
 * string value that looks like an email address or a phone number, whatever
 * its key. "tour_name" is a product name, not a person, and is allowed.
 */
const PII_KEY = /(^|_)(e?mail|phone|tel|mobile|whatsapp_number|name|first_name|last_name|full_name|message|details|passport|address)$/i;
const ALLOWED_KEYS = new Set(["tour_name", "event_name"]);
const EMAIL_VALUE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_VALUE = /\+?\d[\d\s().-]{7,}\d/;

export function sanitizeParams(params: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) continue;
    if (PII_KEY.test(k) && !ALLOWED_KEYS.has(k)) continue;
    if (typeof v === "string" && (EMAIL_VALUE.test(v) || PHONE_VALUE.test(v))) continue;
    out[k] = v;
  }
  return out;
}

/**
 * Where the visitor is, for every event: the language (first path segment),
 * the page type (second segment), and on a tour page the tour's canonical
 * slug, category and private/shared type. The tour page renders those three
 * as data attributes on a hidden marker, because a German tour URL carries the
 * German slug and the client has no catalogue to map it back.
 */
export function pageContext(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const [, language = "", pageType = "home"] = window.location.pathname.split("/");
  const ctx: Record<string, string> = { language, page_type: pageType || "home" };
  const marker = document.querySelector<HTMLElement>("[data-tour-slug]");
  if (marker?.dataset.tourSlug) {
    ctx.tour_slug = marker.dataset.tourSlug;
    if (marker.dataset.tourCategory) ctx.tour_category = marker.dataset.tourCategory;
    if (marker.dataset.tourType) ctx.booking_type = marker.dataset.tourType;
  }
  return ctx;
}

/**
 * A lead was sent: the form's success callback, never the button press.
 * GA4's recommended event name, so the built-in lead reports fill. No value:
 * an enquiry is not money, and confirmed deposits are reported separately
 * (docs/GA4_TRACKING_SETUP.md, Measurement Protocol).
 */
export function trackLead(formType: "tour_booking" | "contact" | "event"): void {
  track("generate_lead", { form_type: formType, lead_source: "website_form" });
  trackConversion("enquiry");
}

/** A tap on a WhatsApp, phone or email link. Navigation is never blocked. */
export function trackContactClick(kind: "whatsapp" | "phone" | "email", location: string): void {
  track(`${kind}_click`, { location });
  if (kind !== "email") trackConversion(kind);
}

/**
 * The deposit button was pressed. That is intent, not payment: the visitor may
 * never pay. Reported as begin_checkout with no value, so no revenue is
 * counted until the office confirms the deposit arrived.
 */
export function trackDepositClick(method: "paypal" | "payment_link"): void {
  track("begin_checkout", { payment_method: method });
  trackConversion("deposit");
}

/**
 * Fire a Google Ads conversion. Only fires once the Ads conversion label is
 * configured via env (NEXT_PUBLIC_ADS_CONVERSION_ID / _LABEL). Call this on the
 * true conversion actions (enquiry sent, WhatsApp opened) so the campaign can
 * optimise. `value`/`currency` help value-based bidding.
 */
export function trackConversion(
  label:
    | "enquiry"
    | "whatsapp"
    | "deposit"
    | "phone",
  opts?: { value?: number; currency?: string },
): void {
  if (typeof window === "undefined") return;
  if (!GA_ID || !hasAnalyticsConsent()) return;

  // Always send the GA4 event so it shows up in Analytics regardless of Ads.
  window.gtag?.("event", `conversion_${label}`, sanitizeParams({
    ...pageContext(),
    value: opts?.value,
    currency: opts?.value === undefined ? undefined : opts?.currency ?? "EUR",
  }));

  // Optionally send the Google Ads conversion if a send_to label is configured.
  const sendTo = ADS_SEND_TO[label];
  if (sendTo) {
    window.gtag?.("event", "conversion", {
      send_to: sendTo,
      value: opts?.value,
      currency: opts?.currency ?? "EUR",
    });
  }
}

// Map each conversion action to its Google Ads "AW-XXXX/LABEL" send_to string.
// Fill these from env once you create the conversion actions in Google Ads.
// Format per action: "AW-1234567890/AbCdEfGhIj".
const ADS_SEND_TO: Record<string, string | undefined> = {
  enquiry: process.env.NEXT_PUBLIC_ADS_SEND_TO_ENQUIRY,
  whatsapp: process.env.NEXT_PUBLIC_ADS_SEND_TO_WHATSAPP,
  deposit: process.env.NEXT_PUBLIC_ADS_SEND_TO_DEPOSIT,
  phone: process.env.NEXT_PUBLIC_ADS_SEND_TO_PHONE,
};
