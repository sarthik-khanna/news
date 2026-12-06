import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogOut } from "lucide-react";
import { DeleteStory } from "@/components/newsroom/delete-story";
import { PublishForm } from "@/components/newsroom/publish-form";
import { SignInForm } from "@/components/newsroom/sign-in-form";
import { RiverMark } from "@/components/news/primitives";
import { articlePath, formatDate } from "@/lib/format";
import { CATEGORIES, fill, getDictionary, isLocale, LANGUAGE_NAMES, type Category, type Locale } from "@/lib/i18n";
import { postToArticle } from "@/lib/newsroom/article";
import type { NewsroomPost } from "@/lib/newsroom/schema";
import { isEditor, newsroomConfig } from "@/lib/newsroom/session";
import { listPosts } from "@/lib/newsroom/store";
import { getNewsroomStrings, type NewsroomStrings } from "@/lib/newsroom/strings";
import { signOut } from "./actions";

// Depends on the editor's sign-in cookie, so it is rendered for every request.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/newsroom">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: getNewsroomStrings(lang).title, robots: { index: false, follow: false } };
}

export default async function NewsroomPage({ params }: PageProps<"/[lang]/newsroom">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const strings = getNewsroomStrings(lang);
  const configured = newsroomConfig() !== null;
  const editor = configured && (await isEditor());
  const categoryLabels = Object.fromEntries(CATEGORIES.map((c) => [c, dict.categories[c].label])) as Record<Category, string>;

  return (
    <>
      <div className="bg-ink text-white">
        <div className="mx-auto flex max-w-[84rem] flex-col gap-6 px-4 py-10 sm:px-6 sm:py-14 md:flex-row md:items-end md:justify-between">
          <div>
            <RiverMark live={editor} className="h-8 [&>span]:w-1" />
            <h1 className="headline-tight mt-4 text-5xl sm:text-6xl">{strings.title}</h1>
            <p className="mt-3 max-w-[56ch] font-body text-lg text-white/80">{strings.intro}</p>
          </div>
          {editor ? (
            <form action={signOut}>
              <input type="hidden" name="ui" value={lang} />
              <button type="submit" className="inline-flex items-center gap-2 border border-white/40 px-4 py-2 font-semibold hover:border-mustard hover:text-mustard">
                <LogOut className="h-4 w-4" aria-hidden />
                {strings.signOut}
              </button>
            </form>
          ) : null}
        </div>
        <div aria-hidden className="h-1.5 bg-mustard" />
      </div>

      <div className="mx-auto max-w-[84rem] px-4 py-10 sm:px-6 sm:py-14">
        {!configured ? (
          <p className="max-w-2xl border-l-[6px] border-mustard bg-white px-5 py-4 text-ink">{strings.notConfigured}</p>
        ) : !editor ? (
          <SignInForm uiLang={lang} strings={strings} />
        ) : (
          <>
            <PublishForm uiLang={lang} strings={strings} categoryLabels={categoryLabels} siteName={dict.site.name} />
            <PublishedList uiLang={lang} strings={strings} categoryLabels={categoryLabels} />
          </>
        )}
      </div>
    </>
  );
}

async function PublishedList({ uiLang, strings, categoryLabels }: { uiLang: Locale; strings: NewsroomStrings; categoryLabels: Record<Category, string> }) {
  let posts: NewsroomPost[];
  try {
    posts = await listPosts();
  } catch (error: unknown) {
    console.error("[newsroom] could not list stories", error);
    return <p className="mt-16 border-l-[6px] border-crimson bg-crimson/10 px-5 py-4 font-semibold text-crimson-deep">{strings.errors.saveFailed}</p>;
  }

  return (
    <section aria-labelledby="published-title" className="mt-20">
      <h2 id="published-title" className="headline-tight border-b-2 border-ink pb-2 text-3xl">
        {strings.yourStories}
      </h2>
      {posts.length ? (
        <ul className="divide-y divide-rule">
          {posts.map((post) => (
            <li key={post.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[0.8125rem] font-semibold text-slate">
                  <span className="text-crimson">{categoryLabels[post.category]}</span>
                  <span className="mx-2 text-rule">|</span>
                  <span lang={post.lang}>{LANGUAGE_NAMES[post.lang].native}</span>
                  <span className="mx-2 text-rule">|</span>
                  <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, uiLang, true)}</time>
                </p>
                <Link href={articlePath(post.lang, postToArticle(post).slug)} lang={post.lang} className="headline story-link mt-1 block text-xl leading-snug hover:text-crimson">
                  {post.title}
                </Link>
              </div>
              <DeleteStory id={post.id} uiLang={uiLang} label={strings.delete} confirmText={fill(strings.deleteConfirm, { title: post.title })} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-8 text-slate">{strings.noStories}</p>
      )}
    </section>
  );
}
