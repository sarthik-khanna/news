import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/lib/i18n";
import { getBreaking } from "@/lib/news";
import { localizeHeadlines } from "@/lib/translate/articles";

export async function GET(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang") ?? "en";
  if (!isLocale(lang)) {
    return NextResponse.json({ success: false, error: "Unsupported language. Use en, hi or pa." }, { status: 400 });
  }

  try {
    const items = await localizeHeadlines(await getBreaking(20), lang);
    const data = items.map(({ id, slug, title, source, publishedAt, category }) => ({ id, slug, title, source, publishedAt, category }));
    return NextResponse.json(
      { success: true, data, meta: { total: data.length, updatedAt: new Date().toISOString() } },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } },
    );
  } catch (error: unknown) {
    console.error("[api/live] failed", error);
    return NextResponse.json({ success: false, error: "Live feed is unavailable right now." }, { status: 502 });
  }
}
