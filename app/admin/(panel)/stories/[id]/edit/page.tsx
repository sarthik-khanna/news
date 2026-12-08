import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoadError } from "@/components/admin/load-error";
import { MetaForm, type MetaEdition } from "@/components/admin/meta-form";
import { PublishForm } from "@/components/admin/publish-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { categoryLabels } from "@/lib/admin/dashboard";
import { requireAdmin } from "@/lib/admin/guard";
import { getDictionary, LOCALES } from "@/lib/i18n";
import { postToArticle } from "@/lib/newsroom/article";
import { metaDescription, storyMeta, type MetaOverrides } from "@/lib/newsroom/meta";
import { readMetaOverrides } from "@/lib/newsroom/meta-store";
import type { NewsroomPost } from "@/lib/newsroom/schema";
import { getPost } from "@/lib/newsroom/store";
import { getNewsroomStrings } from "@/lib/newsroom/strings";
import { localizeStories } from "@/lib/translate/articles";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit story" };

const POST_ID = /^[0-9a-f]{10}$/;

/** The story, or null when the database can't be reached. Undefined when there is no such story. */
async function load(id: string): Promise<NewsroomPost | null | undefined> {
  if (!POST_ID.test(id)) return undefined;
  try {
    return (await getPost(id)) ?? undefined;
  } catch (error: unknown) {
    console.error("[admin] could not read story", error);
    return null;
  }
}

/** Custom text saved for the story, or null when the post_meta table can't be read (not set up yet). */
async function loadOverrides(id: string): Promise<MetaOverrides | null> {
  try {
    return await readMetaOverrides(id);
  } catch (error: unknown) {
    console.error("[admin] could not read custom meta", error);
    return null;
  }
}

/** Each edition's page, automatic text and saved custom text, for the meta form. */
async function metaEditions(post: NewsroomPost, custom: MetaOverrides): Promise<MetaEdition[]> {
  const article = postToArticle(post);
  const editions = await Promise.all(LOCALES.map(async (lang) => (await localizeStories([article], lang))[0]));
  return editions.map((edition) => ({
    lang: edition.lang,
    path: storyMeta(edition).path,
    automatic: { title: edition.title, description: metaDescription(edition) },
    custom: custom[edition.lang] ?? null,
  }));
}

export default async function EditStoryPage({ params }: PageProps<"/admin/stories/[id]/edit">) {
  await requireAdmin();
  const { id } = await params;
  const post = await load(id);
  if (post === undefined) notFound();
  if (post === null) return <LoadError />;
  const strings = getNewsroomStrings("en");
  const custom = await loadOverrides(post.id);
  const editions = await metaEditions(post, custom ?? {});

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{strings.editTitle}</CardTitle>
          <CardDescription>{strings.editIntro}</CardDescription>
        </CardHeader>
        <CardContent>
          <PublishForm
            // Older posts were all saved as English; the form starts on the language they are really in.
            story={{ ...post, lang: postToArticle(post).lang }}
            strings={strings}
            categoryLabels={categoryLabels()}
            siteName={getDictionary("en").site.name}
          />
        </CardContent>
      </Card>
      <Card id="meta" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="text-xl">{strings.metaEditTitle}</CardTitle>
          <CardDescription>{strings.metaEditIntro}</CardDescription>
        </CardHeader>
        <CardContent>
          {custom ? (
            // Remounted after a story edit, so the grey automatic text follows the new headline.
            <MetaForm key={`${post.title}|${post.summary}|${post.lang}`} id={post.id} editions={editions} strings={strings} />
          ) : (
            <p role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
              Custom search and share text needs a database table that isn&apos;t there yet. Run <code>pnpm db:setup</code> once, then reload this page.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
