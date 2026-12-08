import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { switchLocalePath } from "../components/site/nav";
import { articlePath } from "../lib/format";
import { localePath, splitLocalePath } from "../lib/i18n";
import { proxy } from "../proxy";

describe("localePath", () => {
  it("leaves English without a prefix", () => {
    expect(localePath("en")).toBe("/");
    expect(localePath("en", "/")).toBe("/");
    expect(localePath("en", "/sports")).toBe("/sports");
    expect(articlePath("en", "story-abcdef0123")).toBe("/news/story-abcdef0123");
  });

  it("prefixes Hindi and Punjabi", () => {
    expect(localePath("hi")).toBe("/hi");
    expect(localePath("pa", "/digital-play")).toBe("/pa/digital-play");
    expect(articlePath("pa", "ਖ਼ਬਰ-abcdef0123")).toBe(`/pa/news/${encodeURIComponent("ਖ਼ਬਰ-abcdef0123")}`);
  });
});

describe("splitLocalePath", () => {
  it("reads the language from the prefix, English when there is none", () => {
    expect(splitLocalePath("/")).toEqual({ lang: "en", rest: "" });
    expect(splitLocalePath("/sports")).toEqual({ lang: "en", rest: "/sports" });
    expect(splitLocalePath("/en/sports")).toEqual({ lang: "en", rest: "/sports" });
    expect(splitLocalePath("/hi")).toEqual({ lang: "hi", rest: "" });
    expect(splitLocalePath("/pa/news/x-abcdef0123/")).toEqual({ lang: "pa", rest: "/news/x-abcdef0123" });
  });
});

describe("switchLocalePath", () => {
  it("keeps the section when switching edition", () => {
    expect(switchLocalePath("/sports", "hi")).toBe("/hi/sports");
    expect(switchLocalePath("/hi/sports", "en")).toBe("/sports");
    expect(switchLocalePath("/en/sports", "pa")).toBe("/pa/sports");
    expect(switchLocalePath("/", "pa")).toBe("/pa");
    expect(switchLocalePath("/pa", "en")).toBe("/");
  });

  it("keeps the same story when switching language", () => {
    expect(switchLocalePath("/news/story-abcdef0123", "hi")).toBe("/hi/news/story-abcdef0123");
    expect(switchLocalePath("/en/news/story-abcdef0123", "pa")).toBe("/pa/news/story-abcdef0123");
    expect(switchLocalePath("/hi/news/story-abcdef0123", "en")).toBe("/news/story-abcdef0123");
  });
});

describe("proxy", () => {
  const request = (path: string, headers: Record<string, string> = {}) => new NextRequest(`http://localhost${path}`, { headers });
  const rewriteTarget = (res: Response) => res.headers.get("x-middleware-rewrite");

  it("serves English pages at short URLs", () => {
    expect(new URL(rewriteTarget(proxy(request("/"))) ?? "").pathname).toBe("/en");
    expect(new URL(rewriteTarget(proxy(request("/sports?page=2"))) ?? "").pathname).toBe("/en/sports");
    expect(new URL(rewriteTarget(proxy(request("/news/story-abcdef0123"))) ?? "").pathname).toBe("/en/news/story-abcdef0123");
  });

  it("redirects old /en links to the short URL", () => {
    const home = proxy(request("/en"));
    expect(home.status).toBe(308);
    expect(new URL(home.headers.get("location") ?? "").pathname).toBe("/");
    const section = proxy(request("/en/sports?page=2"));
    expect(section.status).toBe(308);
    expect(section.headers.get("location")).toBe("http://localhost/sports?page=2");
  });

  it("passes Hindi and Punjabi through untouched", () => {
    const res = proxy(request("/hi/sports"));
    expect(res.headers.get("location")).toBeNull();
    expect(rewriteTarget(res)).toBeNull();
  });

  it("opens a Hindi or Punjabi reader's own edition from the bare home page only", () => {
    const hindi = proxy(request("/", { "accept-language": "hi-IN,hi;q=0.9,en;q=0.8" }));
    expect(new URL(hindi.headers.get("location") ?? "").pathname).toBe("/hi");
    const saved = proxy(request("/", { cookie: "NEXT_LOCALE=pa", "accept-language": "hi" }));
    expect(new URL(saved.headers.get("location") ?? "").pathname).toBe("/pa");
    const chosenEnglish = proxy(request("/", { cookie: "NEXT_LOCALE=en", "accept-language": "hi" }));
    expect(new URL(rewriteTarget(chosenEnglish) ?? "").pathname).toBe("/en");
    // Explicit English URLs are never bounced to another edition.
    expect(new URL(rewriteTarget(proxy(request("/sports", { "accept-language": "pa" }))) ?? "").pathname).toBe("/en/sports");
  });
});
