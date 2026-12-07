import { describe, expect, it } from "vitest";
import {
  articleId,
  clipSummary,
  decodeEntities,
  htmlToText,
  idFromSlug,
  inferCategory,
  mergeArticles,
  parseFeed,
  slugify,
  upgradeImageUrl,
} from "../lib/parse";
import type { Article } from "../lib/types";

const RSS = `<?xml version="1.0"?>
<rss xmlns:media="http://search.yahoo.com/mrss/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
  <item>
    <title><![CDATA[Punjab News : ਸੁਖਬੀਰ ਬਾਦਲ ਪਹੁੰਚੇ]]></title>
    <link>https://punjabi.abplive.com/news/punjab/story-883732</link>
    <pubDate>Sun, 6 Dec 2026 15:44:33 +0530 </pubDate>
    <dc:creator><![CDATA[ ਸ਼ੰਕਰ ਦਾਸ ]]></dc:creator>
    <description><![CDATA[&lt;p&gt;ਪੰਜਾਬ ਦੀ ਸਿਆਸਤ ਵਿੱਚ &lt;a href=&quot;x&quot;&gt;ਅਕਾਲੀ ਦਲ&lt;/a&gt; ਸਰਗਰਮ।&lt;/p&gt;]]></description>
    <media:content url="https://img.example.com/small.jpg" width="300" medium="image"/>
    <media:content url="https://img.example.com/large.jpg" width="1200" medium="image"/>
  </item>
  <item>
    <title>2026</title>
    <link>http://www.bbc.com/punjabi/articles/abc?at_medium=RSS&amp;x=1</link>
    <description>Short</description>
    <pubDate>Sun, 06 Dec 2026 09:53:57 GMT</pubDate>
    <media:thumbnail width="240" url="https://ichef.bbci.co.uk/ace/ws/240/cpsprodpb/a.jpg"/>
  </item>
  <item>
    <title>Missing link is skipped</title>
  </item>
  <item>
    <title>Undated item is skipped</title>
    <link>https://example.com/undated</link>
  </item>
  <item>
    <title>Modi in Moga - Punjabi Tribune</title>
    <link>https://news.google.com/rss/articles/xyz</link>
    <pubDate>Sun, 06 Dec 2026 08:00:00 GMT</pubDate>
    <source url="https://www.punjabitribuneonline.com">Punjabi Tribune</source>
    <description>&lt;a href="x"&gt;Modi in Moga&lt;/a&gt;&amp;nbsp;&lt;font&gt;Punjabi Tribune&lt;/font&gt;</description>
  </item>
</channel>
</rss>`;

describe("decodeEntities / htmlToText", () => {
  it("decodes numeric and named entities", () => {
    expect(decodeEntities("&#8216;I don&#8217;t&#x2019; &amp; &nbsp;")).toBe("‘I don’t’ &  ");
  });

  it("strips escaped html into paragraphs", () => {
    expect(htmlToText("&lt;p&gt;One &lt;b&gt;two&lt;/b&gt;&lt;/p&gt;&lt;p&gt;Three&lt;/p&gt;")).toBe("One two\nThree");
  });
});

describe("parseFeed", () => {
  const items = parseFeed(RSS, { lang: "pa", category: null, source: "ABP Sanjha" });

  it("skips items without a link or a date", () => {
    expect(items).toHaveLength(3);
  });

  it("extracts title, summary, author and the widest media image", () => {
    const [first] = items;
    expect(first.title).toBe("Punjab News : ਸੁਖਬੀਰ ਬਾਦਲ ਪਹੁੰਚੇ");
    expect(first.summary).toBe("ਪੰਜਾਬ ਦੀ ਸਿਆਸਤ ਵਿੱਚ ਅਕਾਲੀ ਦਲ ਸਰਗਰਮ।");
    expect(first.author).toBe("ਸ਼ੰਕਰ ਦਾਸ");
    expect(first.image).toBe("https://img.example.com/large.jpg");
    expect(first.category).toBe("news");
    expect(first.publishedAt).toBe("2026-12-06T10:14:33.000Z");
  });

  it("keeps numeric titles as text and upsizes BBC thumbnails", () => {
    const bbc = items[1];
    expect(bbc.title).toBe("2026");
    expect(bbc.summary).toBe("");
    expect(bbc.image).toBe("https://ichef.bbci.co.uk/ace/ws/800/cpsprodpb/a.jpg");
  });

  it("uses the Google News <source> as publisher and trims it from the title", () => {
    const gn = parseFeed(RSS, { lang: "en", category: "news", source: "Google News" })[2];
    expect(gn.source).toBe("Punjabi Tribune");
    expect(gn.title).toBe("Modi in Moga");
    expect(gn.summary).toBe("");
    expect(gn.category).toBe("news");
  });

  it("returns nothing for malformed or empty documents", () => {
    expect(parseFeed("<html><body>blocked</body></html>", { lang: "en", category: "news", source: "X" })).toEqual([]);
  });
});

describe("slugs and ids", () => {
  it("builds unicode slugs that round-trip to the id", () => {
    const id = articleId("https://example.com/a");
    expect(id).toMatch(/^[0-9a-f]{10}$/);
    const slug = slugify("ਪੰਜਾਬ ਵਿਧਾਨ ਸਭਾ: ਵਿਸ਼ੇਸ਼ ਸੈਸ਼ਨ!", id);
    expect(slug).toBe(`ਪੰਜਾਬ-ਵਿਧਾਨ-ਸਭਾ-ਵਿਸ਼ੇਸ਼-ਸੈਸ਼ਨ-${id}`);
    expect(idFromSlug(encodeURIComponent(slug))).toBe(id);
  });

  it("rejects slugs without a valid id", () => {
    expect(idFromSlug("hello-world")).toBeNull();
  });
});

describe("clipSummary", () => {
  it("keeps short text and cuts long text at a sentence end", () => {
    expect(clipSummary("Short one.")).toBe("Short one.");
    const long = `${"ਪਹਿਲਾ ਵਾਕ ਹੈ। ".repeat(10)}${"x ".repeat(400)}`;
    const clipped = clipSummary(long, 200);
    expect(clipped.endsWith("।")).toBe(true);
    expect(clipped.length).toBeLessThanOrEqual(200);
  });

  it("falls back to a word boundary with an ellipsis", () => {
    expect(clipSummary("word ".repeat(100), 50)).toMatch(/word…$/);
  });
});

describe("helpers", () => {
  it("infers categories from URL paths", () => {
    expect(inferCategory("https://x.com/sports/cricket/a")).toBe("sports");
    expect(inferCategory("https://x.com/entertainment/bollywood/a")).toBe("entertainment");
    expect(inferCategory("https://x.com/technology/gaming/a")).toBe("digital-play");
    expect(inferCategory("https://x.com/cities/chandigarh/a")).toBe("news");
  });

  it("files tech stories under Technology and gaming ones under Digital Play", () => {
    expect(inferCategory("https://x.com/technology/tech-news/a")).toBe("technology");
    expect(inferCategory("https://x.com/gadgets/mobiles/a")).toBe("technology");
    expect(inferCategory("https://x.com/technology/ai/a")).toBe("technology");
    expect(inferCategory("https://x.com/games/esports/a")).toBe("digital-play");
  });

  it("ignores the title slug and partial words when inferring a section", () => {
    expect(inferCategory("https://x.com/india-news/transport-strike-hits-sports-fans")).toBe("news");
    expect(inferCategory("https://x.com/news/scotland-lottery/a")).toBe("news");
    expect(inferCategory("https://x.com/news/gamechanger-policy/a")).toBe("news");
  });

  it("removes XML-illegal control characters", () => {
    expect(decodeEntities("a&#1;b\u0007c")).toBe("abc");
  });

  it("forces https on images", () => {
    expect(upgradeImageUrl("//cdn.x.com/a.jpg")).toBe("https://cdn.x.com/a.jpg");
    expect(upgradeImageUrl("http://cdn.x.com/a.jpg")).toBe("https://cdn.x.com/a.jpg");
  });

  it("merges lists newest first without duplicate titles", () => {
    const make = (id: string, title: string, at: string): Article => ({
      id, slug: id, lang: "en", category: "news", title, summary: "", link: `https://x/${id}`,
      image: null, source: "X", author: null, publishedAt: at,
    });
    const merged = mergeArticles([
      [make("a", "Same story", "2026-12-06T01:00:00Z"), make("b", "Older", "2026-12-05T01:00:00Z")],
      [make("c", "Same Story!", "2026-12-06T02:00:00Z"), make("d", "Newest", "2026-12-06T03:00:00Z")],
    ]);
    expect(merged.map((a) => a.id)).toEqual(["d", "a", "b"]);
  });
});
