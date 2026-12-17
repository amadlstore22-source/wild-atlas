/**
 * Anonymous count of AI assistants reading the site for someone
 * (owner, 2026-12-17: "why does this agent activity still show no data").
 *
 * Clarity's "Agent activity" sat at zero because Clarity loads only after a
 * visitor clicks "Accept all", and an assistant fetching a page never clicks
 * the banner. The server still sees the request, so it is counted here, in
 * the proxy, before any page is served: date, which assistant, language and
 * page. Nothing about the person who asked the assistant, no cookie, no IP.
 *
 * Only fetchers that act on a person's question are counted (ChatGPT-User,
 * Claude-User, Perplexity-User, MistralAI-User, and ChatGPT's agent mode, which
 * signs its requests with a Signature-Agent header). Index crawlers such as
 * GPTBot, ClaudeBot, PerplexityBot and OAI-SearchBot are left out on purpose:
 * they fetch thousands of pages a day, say nothing about real questions, and
 * would exhaust the sheet script's daily quota.
 *
 * Rows go to the "AI agent visits" tab of the enquiry sheet. The secret
 * travels as clickSecret, like app/api/wa-tap, so a copy of the sheet script
 * older than this feature rejects the row instead of writing a blank enquiry.
 */
import { isSitePath } from "@/lib/whatsapp-taps";

/** User-triggered AI fetchers, by the token each one sends in its user agent. */
export const AI_AGENTS = [
  { name: "ChatGPT", ua: /ChatGPT-User/i },
  { name: "Claude", ua: /Claude-User/i },
  { name: "Perplexity", ua: /Perplexity-User/i },
  { name: "Mistral", ua: /MistralAI-User/i },
] as const;

/** Which assistant made this request, or null for people and index crawlers. */
export function agentFor(userAgent: string, signatureAgent: string | null = null): string | null {
  for (const a of AI_AGENTS) if (a.ua.test(userAgent)) return a.name;
  // ChatGPT agent mode browses with an ordinary Chrome user agent and signs
  // each request instead (Signature-Agent: "https://chatgpt.com").
  if (signatureAgent && /chatgpt\.com/i.test(signatureAgent)) return "ChatGPT agent";
  return null;
}

/** The page as recorded: a plain site path, or "(other)" for anything else, so
 *  a query string or a made-up URL never reaches the sheet. */
export function recordedPath(pathname: string): string {
  const p = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  if (p === "/") return "/";
  return isSitePath(p) ? p : "(other)";
}

// One serverless instance writes at most this many rows an hour. A runaway
// agent then costs a bounded number of sheet calls, never the daily quota.
const MAX_PER_HOUR = 200;
let windowStart = 0;
let written = 0;

function underLimit(now: number): boolean {
  if (now - windowStart > 60 * 60 * 1000) {
    windowStart = now;
    written = 0;
  }
  return ++written <= MAX_PER_HOUR;
}

/** The sheet write for this request, or null when there is nothing to count.
 *  The proxy hands the promise to waitUntil, so the page is never delayed and
 *  a sheet failure is logged and swallowed. */
export function agentVisitWrite(
  headers: Headers,
  pathname: string,
  now = Date.now(),
): Promise<void> | null {
  const agent = agentFor(headers.get("user-agent") ?? "", headers.get("signature-agent"));
  if (!agent) return null;
  const url = process.env.SHEET_WEBHOOK_URL;
  const secret = process.env.SHEET_WEBHOOK_SECRET;
  if (!url || !secret || !underLimit(now)) return null;
  const path = recordedPath(pathname);
  const lang = path.startsWith("/") ? path.split("/")[1] : "";
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "agent", clickSecret: secret, at: new Date(now).toISOString(), agent, lang, path }),
    signal: AbortSignal.timeout(4000),
    redirect: "follow",
  }).then(
    () => undefined,
    (err) => console.error("[agent-visit] could not write to sheet:", err),
  );
}
