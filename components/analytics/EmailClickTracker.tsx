"use client";

import { useEffect } from "react";
import { trackContactClick } from "@/lib/analytics";

/**
 * Reports taps on email links (mailto:) to GA4 as email_click. The email
 * address is printed in the footer, the CTA banner, the contact page and the
 * legal pages, several of them server components, so one capture-phase
 * listener on the document covers them all, the same way WhatsAppTapCounter
 * covers WhatsApp links. WhatsApp and phone links are not handled here: their
 * components already report the click, and doing it twice would double-count.
 *
 * Nothing about the address or the visitor is sent; trackContactClick is a
 * no-op without analytics consent.
 */
export default function EmailClickTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="mailto:"]');
      if (!a) return;
      const location = a.closest("footer") ? "footer" : a.closest("header") ? "header" : "page";
      try {
        trackContactClick("email", location);
      } catch {
        // Tracking must never get in the way of the click.
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
