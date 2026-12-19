import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { agentFor, agentVisitWrite, recordedPath } from "@/lib/ai-agent-visits";

/**
 * AI agent visits, 2026-12-17. Clarity's "Agent activity" showed 0 sessions for
 * weeks while ChatGPT was sending visitors to the Toubkal and Sahara pages.
 * Clarity loads only after "Accept all", and an assistant fetching a page for
 * someone never clicks the banner, so it was blind to every one of them.
 * The proxy now counts those requests itself and writes date, assistant,
 * language and page to the "AI agent visits" tab of the enquiry sheet.
 *
 * Nothing else notices if this breaks:
 *  - a new redirect added above the counting line in proxy() returns first,
 *    and every assistant that hits that redirect stops being counted;
 *  - counting index crawlers (GPTBot, ClaudeBot) would write thousands of rows
 *    a day and exhaust the sheet script's quota, so enquiries stop logging too;
 *  - a query string reaching the sheet could carry what someone typed;
 *  - the sheet script without kind 'agent' writes nothing, silently.
 */
const ROOT = join(__dirname, "..", "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

const UA = {
  chatgptUser: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
  claudeUser: "Mozilla/5.0 (compatible; Claude-User/1.0; +https://www.anthropic.com)",
  perplexityUser: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)",
  gptbot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.1; +https://openai.com/gptbot",
  claudebot: "Mozilla/5.0 (compatible; ClaudeBot/1.0; +https://www.anthropic.com)",
  searchbot: "Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)",
  chrome: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("AI assistants reading the site are counted without cookies", () => {
  it("counts assistants acting on someone's question", () => {
    expect(agentFor(UA.chatgptUser)).toBe("ChatGPT");
    expect(agentFor(UA.claudeUser)).toBe("Claude");
    expect(agentFor(UA.perplexityUser)).toBe("Perplexity");
    expect(agentFor(UA.chrome, '"https://chatgpt.com"')).toBe("ChatGPT agent");
  });

  it("leaves out people and index crawlers", () => {
    for (const ua of [UA.chrome, UA.gptbot, UA.claudebot, UA.searchbot]) {
      expect(agentFor(ua), `${ua} must not be counted: crawlers would exhaust the sheet quota`).toBeNull();
    }
  });

  it("records a plain site path, never a query string or a made-up URL", () => {
    expect(recordedPath("/en/tours/sahara-3day")).toBe("/en/tours/sahara-3day");
    expect(recordedPath("/fr/blog/prix-guide-toubkal/")).toBe("/fr/blog/prix-guide-toubkal");
    expect(recordedPath("/")).toBe("/");
    expect(recordedPath("/en/tours?q=my phone 0612")).toBe("(other)");
    expect(recordedPath("/wp-admin/../../etc")).toBe("(other)");
  });

  it("sends date, assistant, language and page, and nothing else", async () => {
    vi.stubEnv("SHEET_WEBHOOK_URL", "https://sheet.example/exec");
    vi.stubEnv("SHEET_WEBHOOK_SECRET", "s");
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const w = agentVisitWrite(new Headers({ "user-agent": UA.claudeUser }), "/de/tours/toubkal-2day", 1_000);
    expect(w).not.toBeNull();
    await w;
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(Object.keys(body).sort()).toEqual(["agent", "at", "clickSecret", "kind", "lang", "path"]);
    expect(body).toMatchObject({ kind: "agent", agent: "Claude", lang: "de", path: "/de/tours/toubkal-2day" });
  });

  it("a sheet failure never throws into the page", async () => {
    vi.stubEnv("SHEET_WEBHOOK_URL", "https://sheet.example/exec");
    vi.stubEnv("SHEET_WEBHOOK_SECRET", "s");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(agentVisitWrite(new Headers({ "user-agent": UA.chatgptUser }), "/en", 2_000)).resolves.toBeUndefined();
  });

  it("proxy() counts before its first redirect can return", () => {
    const src = read("proxy.ts");
    const body = src.slice(src.indexOf("export function proxy("));
    const count = body.indexOf("agentVisitWrite(");
    const hostFiles = body.indexOf("HOST_LEVEL_FILES.has(");
    const www = body.indexOf('host.startsWith("www.")');
    expect(count, "proxy() must call agentVisitWrite and hand it to event.waitUntil").toBeGreaterThan(0);
    expect(count > hostFiles && count < www,
      "Keep the agentVisitWrite call right after the robots/sitemap pass-through and before\n" +
      "the www redirect, or assistants that hit a redirect stop being counted.").toBe(true);
    expect(body).toMatch(/event\?\.waitUntil\(agentVisit\)/);
  });

  it("the sheet script setup knows kind 'agent'", () => {
    expect(read("docs/ENQUIRY_SHEET_SETUP.md"), "The Apps Script in docs/ENQUIRY_SHEET_SETUP.md must handle data.kind === 'agent'")
      .toMatch(/data\.kind === 'agent'/);
  });
});
