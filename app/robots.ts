import type { MetadataRoute } from "next";

/**
 * A crawler obeys only the most specific group that names it, so every named
 * bot below must repeat the `/api/` disallow. Until 2026-12-16 only the `*`
 * group carried it, which let GPTBot, ClaudeBot and the rest into `/api/`
 * (see __tests__/lib/robots-groups.test.ts).
 *
 * AI bots fall into two kinds, both allowed on purpose (owner, 2026-12-16):
 * - search and user-fetch bots put our pages in AI answers with a link:
 *   OAI-SearchBot and ChatGPT-User (ChatGPT search), PerplexityBot and
 *   Perplexity-User, Claude-SearchBot and Claude-User, Bingbot (Copilot, and
 *   ChatGPT search relies on Bing's index too);
 * - training bots teach future models who we are: GPTBot, ClaudeBot,
 *   anthropic-ai, CCBot, Google-Extended, Applebot-Extended.
 */
const API = "/api/";
const BOTS = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "PerplexityBot",
  "Perplexity-User",
  "Claude-SearchBot",
  "Claude-User",
  "ClaudeBot",
  "anthropic-ai",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // /llms.txt is already covered by `allow: "/"`, so naming it changes
      // nothing for a crawler that parses robots.txt correctly. It is listed
      // because robots.txt is the first file an AI agent fetches and several
      // assistants surface the paths they find there — this is a discovery
      // hint, not an access rule.
      { userAgent: "*", allow: ["/", "/llms.txt"], disallow: API },
      ...BOTS.map((userAgent) => ({ userAgent, allow: "/", disallow: API })),
    ],
    sitemap: "https://marrakechecotours.com/sitemap.xml",
  };
}
