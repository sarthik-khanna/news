import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Article } from "../lib/types";

/** In-memory stand-in for the `translations` table. */
const fake = vi.hoisted(() => {
  const rows = new Map<string, string>();
  const state = { broken: false };
  async function query(sql: string, params: unknown[] = []) {
    if (state.broken) throw new Error('relation "translations" does not exist');
    if (sql.includes("SELECT source_hash")) {
      const [lang, hashes] = params as [string, string[]];
      return hashes.filter((h) => rows.has(`${lang}:${h}`)).map((h) => ({ source_hash: h, text: rows.get(`${lang}:${h}`) }));
    }
    if (sql.includes("INSERT INTO translations")) {
      const [lang, hashes, texts] = params as [string, string[], string[]];
      hashes.forEach((h, i) => rows.set(`${lang}:${h}`, texts[i]));
      return [];
    }
    throw new Error(`Unexpected SQL in test: ${sql}`);
  }
  return { rows, state, query };
});

vi.mock("../lib/db", () => ({ db: () => ({ query: fake.query }), isDatabaseConfigured: () => true }));

/** Stand-in for Google: "translates" by prefixing the target language. */
async function fakeGoogle(url: string, init: RequestInit): Promise<Response> {
  const params = new URL(url).searchParams;
  const to = params.get("tl");
  const sent = (init.body as URLSearchParams).getAll("q");
  const out = sent.map((t) => (params.get("sl") === "auto" ? [`${to}:${t}`, "hi"] : `${to}:${t}`));
  return new Response(JSON.stringify(out), { status: 200 });
}

const google = vi.fn(fakeGoogle);
const sentTexts = () => google.mock.calls.flatMap(([, init]) => (init.body as URLSearchParams).getAll("q"));

/** A fresh module graph, so each test starts with an empty memory cache. */
async function load() {
  vi.resetModules();
  const [service, localize] = await Promise.all([import("../lib/translate"), import("../lib/translate/articles")]);
  return { ...service, ...localize };
}

beforeEach(() => {
  fake.rows.clear();
  fake.state.broken = false;
  google.mockReset();
  google.mockImplementation(fakeGoogle);
  vi.stubGlobal("fetch", google);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("translateTexts", () => {
  it("leaves English untouched without calling Google", async () => {
    const { translateTexts } = await load();
    expect(await translateTexts(["Rain in Ludhiana"], "en")).toEqual(["Rain in Ludhiana"]);
    expect(google).not.toHaveBeenCalled();
  });

  it("translates into the asked language, keeping the order", async () => {
    const { translateTexts } = await load();
    expect(await translateTexts(["One", "", "Two"], "pa")).toEqual(["pa:One", "", "pa:Two"]);
    expect(sentTexts()).toEqual(["One", "Two"]);
  });

  it("translates each text once, then serves it from memory", async () => {
    const { translateTexts } = await load();
    await translateTexts(["Same headline", "Same headline"], "hi");
    expect(await translateTexts(["Same headline"], "hi")).toEqual(["hi:Same headline"]);
    expect(sentTexts()).toEqual(["Same headline"]);
  });

  it("sends a text once when two renders ask at the same moment", async () => {
    const { translateTexts } = await load();
    const [a, b] = await Promise.all([translateTexts(["Breaking"], "hi"), translateTexts(["Breaking"], "hi")]);
    expect([a, b]).toEqual([["hi:Breaking"], ["hi:Breaking"]]);
    expect(sentTexts()).toEqual(["Breaking"]);
  });

  it("reuses translations saved in the database by an earlier run", async () => {
    await (await load()).translateTexts(["Saved headline"], "hi");
    google.mockClear();
    const { translateTexts } = await load();
    expect(await translateTexts(["Saved headline"], "hi")).toEqual(["hi:Saved headline"]);
    expect(google).not.toHaveBeenCalled();
  });

  it("keeps working when the translations table is missing", async () => {
    fake.state.broken = true;
    const { translateTexts } = await load();
    expect(await translateTexts(["No table"], "hi")).toEqual(["hi:No table"]);
  });

  it("retries once after a dropped request", async () => {
    google.mockRejectedValueOnce(new DOMException("timed out", "TimeoutError"));
    const { translateTexts } = await load();
    expect(await translateTexts(["Flaky"], "pa")).toEqual(["pa:Flaky"]);
    expect(google).toHaveBeenCalledTimes(2);
  });

  it("shows English when Google fails, saves nothing, and waits before trying again", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    google.mockImplementation(async () => new Response("busy", { status: 503 }));
    const { translateTexts } = await load();
    expect(await translateTexts(["Down"], "hi")).toEqual(["Down"]);
    expect(fake.rows.size).toBe(0);

    google.mockClear();
    google.mockImplementation(fakeGoogle);
    expect(await translateTexts(["Down"], "hi")).toEqual(["Down"]);
    expect(google).not.toHaveBeenCalled();

    vi.setSystemTime(Date.now() + 2 * 60_000);
    expect(await translateTexts(["Down"], "hi")).toEqual(["hi:Down"]);
  });

  it("does not retry straight away when Google says it is rate limiting", async () => {
    google.mockImplementation(async () => new Response("slow down", { status: 429 }));
    const { translateTexts } = await load();
    expect(await translateTexts(["Limited"], "hi")).toEqual(["Limited"]);
    expect(google).toHaveBeenCalledTimes(1);
  });

  it("keeps paragraph breaks and splits very long paragraphs", async () => {
    const { translateTexts } = await load();
    const sentence = "The council met on Monday to discuss the new water supply plan. ";
    const long = sentence.repeat(60).trim();
    const [out] = await translateTexts([`First line.\n\n${long}`], "hi");
    const lines = out.split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe("hi:First line.");
    expect(lines[1]).toBe("");
    expect(Math.max(...sentTexts().map((t) => t.length))).toBeLessThanOrEqual(1500);
    expect(lines[2].replaceAll("hi:", "")).toBe(long);
  });

  it("splits a big list into several requests", async () => {
    const { translateTexts } = await load();
    const texts = Array.from({ length: 120 }, (_, i) => `Headline ${i}`);
    expect(await translateTexts(texts, "hi")).toEqual(texts.map((t) => `hi:${t}`));
    expect(google.mock.calls.length).toBeGreaterThan(1);
  });

  it("lets Google detect the language of text that was typed in Hindi or Punjabi", async () => {
    const { translateTexts } = await load();
    const english = "PM opens the new terminal, says ‘जय हिन्द’ to the crowd";
    const punjabi = "ਔਰਤਾਂ ਲਈ 33 ਫੀਸਦੀ ਰਾਖਵਾਂਕਰਨ ਬਿੱਲ ਪਾਸ";
    expect(await translateTexts([english, punjabi], "hi")).toEqual([`hi:${english}`, `hi:${punjabi}`]);
    const sources = google.mock.calls.map(([url, init]) => [new URL(url).searchParams.get("sl"), (init.body as URLSearchParams).getAll("q")]);
    expect(sources).toEqual([
      ["en", [english]],
      ["auto", [punjabi]],
    ]);
  });

  it("keeps English when the reply has the wrong number of translations", async () => {
    google.mockImplementation(async () => new Response(JSON.stringify(["only one"]), { status: 200 }));
    const { translateTexts } = await load();
    expect(await translateTexts(["A", "B"], "hi")).toEqual(["A", "B"]);
  });
});

describe("translateQuery", () => {
  it("turns a Punjabi or Hindi search into English", async () => {
    const { translateQuery } = await load();
    expect(await translateQuery("ਮੌਸਮ")).toBe("en:ਮੌਸਮ");
    expect(fake.rows.size).toBe(0);
  });

  it("gives up quietly when Google is unavailable", async () => {
    google.mockImplementation(async () => new Response("busy", { status: 503 }));
    const { translateQuery } = await load();
    expect(await translateQuery("ਮੌਸਮ")).toBeNull();
  });

  it("never lets a failed search pause the translation of stories", async () => {
    google.mockImplementation(async () => new Response("slow down", { status: 429 }));
    const { translateQuery, translateTexts } = await load();
    expect(await translateQuery("ਮੌਸਮ")).toBeNull();

    google.mockImplementation(fakeGoogle);
    expect(await translateTexts(["Still translated"], "pa")).toEqual(["pa:Still translated"]);
  });

  it("caps how many searches reach Google each minute", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { translateQuery } = await load();
    for (let i = 0; i < 50; i += 1) await translateQuery(`ਖੋਜ ${i}`);
    expect(google).toHaveBeenCalledTimes(30);
    expect(await translateQuery("ਖੋਜ 0")).toBe("en:ਖੋਜ 0");

    vi.setSystemTime(Date.now() + 61_000);
    expect(await translateQuery("ਨਵੀਂ ਖੋਜ")).toBe("en:ਨਵੀਂ ਖੋਜ");
  });
});

describe("rate-limit pause", () => {
  it("is not cut short by a slower request failing afterwards", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    let slowCalls = 0;
    google.mockImplementation(async (_url, init) => {
      if ((init.body as URLSearchParams).get("q") !== "Slow") return new Response("slow down", { status: 429 });
      slowCalls += 1;
      if (slowCalls === 2) await gate;
      return new Response("busy", { status: 503 });
    });
    const { translateTexts } = await load();
    const slow = translateTexts(["Slow"], "hi");
    await vi.waitFor(() => expect(slowCalls).toBe(2));
    await translateTexts(["Limited"], "hi");
    release();
    await slow;

    google.mockImplementation(fakeGoogle);
    vi.setSystemTime(Date.now() + 2 * 60_000);
    expect(await translateTexts(["Later"], "hi")).toEqual(["Later"]);
  });
});

describe("localizing articles", () => {
  const story: Article = {
    id: "abcdef0123",
    slug: "rain-in-ludhiana-abcdef0123",
    lang: "en",
    category: "news",
    title: "Rain in Ludhiana",
    summary: "Heavy showers are expected through the evening.",
    link: "https://example.com/rain",
    image: "https://example.com/rain.jpg",
    source: "NDTV",
    author: "A Reporter",
    publishedAt: "2026-12-08T10:00:00.000Z",
  };

  it("keeps the same story, link and photo in every language", async () => {
    const { localizeStories } = await load();
    const [hindi] = await localizeStories([story], "hi");
    expect(hindi).toMatchObject({
      id: story.id,
      slug: story.slug,
      link: story.link,
      image: story.image,
      source: "NDTV",
      lang: "hi",
      title: "hi:Rain in Ludhiana",
      summary: "hi:Heavy showers are expected through the evening.",
    });
    expect(story.title).toBe("Rain in Ludhiana");
  });

  it("translates headlines only, leaving no English summary behind", async () => {
    const { localizeHeadlines } = await load();
    const [punjabi] = await localizeHeadlines([story], "pa");
    expect(punjabi.title).toBe("pa:Rain in Ludhiana");
    expect(punjabi.summary).toBe("");
    expect(sentTexts()).toEqual(["Rain in Ludhiana"]);
  });

  it("translates our own story in full, under the site's name in that language", async () => {
    const { localizeStories } = await load();
    const [punjabi] = await localizeStories([{ ...story, origin: "newsroom", source: "Taran Updates", body: "Full text." }], "pa");
    expect(punjabi.body).toBe("pa:Full text.");
    expect(punjabi.source).toBe("ਤਰਨ ਅੱਪਡੇਟਸ");
    expect(punjabi.link).toContain("/pa/news/rain-in-ludhiana-abcdef0123");
  });

  const punjabiPost: Article = {
    ...story,
    id: "fedcba9876",
    slug: "ਲੁਧਿਆਣਾ-ਵਿੱਚ-ਮੀਂਹ-fedcba9876",
    lang: "pa",
    title: "ਲੁਧਿਆਣਾ ਵਿੱਚ ਮੀਂਹ",
    summary: "ਸ਼ਾਮ ਤੱਕ ਭਾਰੀ ਮੀਂਹ ਦੀ ਸੰਭਾਵਨਾ ਹੈ।",
    body: "ਪੂਰੀ ਖ਼ਬਰ।",
    source: "ਤਰਨ ਅੱਪਡੇਟਸ",
    origin: "newsroom",
  };

  it("shows a Punjabi post as written on the Punjabi page", async () => {
    const { localizeStories, localizeHeadlines } = await load();
    expect(await localizeStories([punjabiPost], "pa")).toEqual([punjabiPost]);
    expect((await localizeHeadlines([punjabiPost], "pa"))[0].summary).toBe(punjabiPost.summary);
    expect(google).not.toHaveBeenCalled();
  });

  it("translates a Punjabi post into English and Hindi, from Punjabi", async () => {
    const { localizeStories } = await load();
    const [english] = await localizeStories([punjabiPost], "en");
    const [hindi] = await localizeStories([punjabiPost], "hi");
    expect(english).toMatchObject({ lang: "en", title: "en:ਲੁਧਿਆਣਾ ਵਿੱਚ ਮੀਂਹ", body: "en:ਪੂਰੀ ਖ਼ਬਰ।", source: "Taran Updates", slug: punjabiPost.slug });
    expect(english.link).toContain(`/news/${encodeURIComponent(punjabiPost.slug)}`);
    expect(english.link).not.toContain("/pa/");
    expect(hindi).toMatchObject({ lang: "hi", title: "hi:ਲੁਧਿਆਣਾ ਵਿੱਚ ਮੀਂਹ" });
    // Gurmukhi is sent with the source language left to Google, never as English.
    expect(google.mock.calls.every(([url]) => new URL(url).searchParams.get("sl") === "auto")).toBe(true);
  });

  it("translates only the stories not already in the page's language", async () => {
    const { localizeHeadlines } = await load();
    const out = await localizeHeadlines([story, punjabiPost], "en");
    expect(out.map((a) => a.title)).toEqual(["Rain in Ludhiana", "en:ਲੁਧਿਆਣਾ ਵਿੱਚ ਮੀਂਹ"]);
    expect(sentTexts()).toEqual(["ਲੁਧਿਆਣਾ ਵਿੱਚ ਮੀਂਹ"]);
  });

  it("returns named lists in the same shape, translating shared stories once", async () => {
    const { localizeGroups } = await load();
    const other = { ...story, id: "0123abcdef", title: "Second story" };
    const out = await localizeGroups({ first: [story], second: [other, story], none: [] }, "hi");
    expect(out.first.map((a) => a.title)).toEqual(["hi:Rain in Ludhiana"]);
    expect(out.second.map((a) => a.title)).toEqual(["hi:Second story", "hi:Rain in Ludhiana"]);
    expect(out.none).toEqual([]);
    expect(sentTexts()).toEqual(["Rain in Ludhiana", "Second story"]);
  });
});
