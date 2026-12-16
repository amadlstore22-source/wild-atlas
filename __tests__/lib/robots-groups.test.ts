import { describe, it, expect } from "vitest";
import robots from "@/app/robots";

/**
 * A crawler follows only the most specific User-agent group that names it and
 * ignores `*` entirely. robots.ts had `disallow: /api/` on `*` only, and a
 * group of its own (with just `allow: /`) for GPTBot, ChatGPT-User,
 * PerplexityBot, ClaudeBot, anthropic-ai, CCBot, Googlebot and Bingbot. Every
 * named bot was therefore allowed into /api/, the opposite of the intent. It
 * read correctly to anyone skimming the file, which is why it lasted. Found
 * in the AI SEO audit of 16 December 2026.
 *
 * Rule: every group blocks /api/, and the AI search bots that put us in
 * answers stay allowed on the public site.
 */
describe("robots.txt groups", () => {
  const { rules } = robots();
  const groups = Array.isArray(rules) ? rules : [rules];

  it("every user-agent group disallows /api/", () => {
    const bad = groups
      .filter((g) => ![g.disallow].flat().includes("/api/"))
      .map((g) => [g.userAgent].flat().join(","));
    expect(bad, "Add disallow: \"/api/\" to these groups in app/robots.ts:\n  " + bad.join("\n  ")).toEqual([]);
  });

  it("AI search and fetch bots are allowed on the public site", () => {
    const named = (ua: string) => groups.find((g) => [g.userAgent].flat().includes(ua));
    for (const ua of ["OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot", "Bingbot", "Googlebot"]) {
      const g = named(ua) ?? named("*");
      expect([g?.allow].flat(), `${ua} must be allowed on /`).toContain("/");
    }
  });
});
