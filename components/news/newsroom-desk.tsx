import Link from "next/link";
import { articlePath } from "@/lib/format";
import { fill, type Dictionary, type Locale } from "@/lib/i18n";
import type { Article } from "@/lib/types";
import { NewsImage, TimeAgo } from "./client-bits";
import { Kicker, RiverMark } from "./primitives";

interface NewsroomDeskProps {
  lang: Locale;
  dict: Dictionary;
  articles: Article[];
  title: string;
  note: string;
}

/**
 * Our own reporting, set apart from the wire: a mustard-ruled band with the
 * newest story large and the rest as a bylined list.
 */
export function NewsroomDesk({ lang, dict, articles, title, note }: NewsroomDeskProps) {
  const [lead, ...rest] = articles;
  if (!lead) return null;

  return (
    <section aria-labelledby="newsroom-desk-title" className="mx-auto mt-14 max-w-[84rem] px-4 sm:px-6">
      <div className="border-t-[6px] border-mustard bg-white">
        <div className="flex items-center gap-3 px-5 pt-5 sm:px-7">
          <RiverMark live className="h-6 [&>span]:w-1" />
          <div>
            <h2 id="newsroom-desk-title" className="headline-tight text-3xl leading-none sm:text-4xl">
              {title}
            </h2>
            <p className="mt-1 text-sm text-slate">{note}</p>
          </div>
        </div>

        <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-12">
          <article className="group relative grid gap-5 sm:grid-cols-2 lg:col-span-8">
            <NewsImage src={lead.image} alt="" source={lead.source} className="aspect-[4/3] rounded-[3px]" />
            <div className="flex flex-col">
              <Kicker lang={lang} category={lead.category} dict={dict} />
              <h3 className="headline-tight mt-2 text-[1.9rem] leading-[1.08]">
                <Link href={articlePath(lang, lead.slug)} className="after:absolute after:inset-0 after:content-[''] group-hover:text-crimson">
                  {lead.title}
                </Link>
              </h3>
              <p className="mt-3 line-clamp-4 font-body text-[1.05rem] leading-relaxed text-ink/80">{lead.summary}</p>
              <Byline article={lead} lang={lang} dict={dict} />
            </div>
          </article>

          {rest.length ? (
            <ol className="divide-y divide-rule border-rule lg:col-span-4 lg:border-l lg:pl-8">
              {rest.map((a) => (
                <li key={a.id} className="group relative py-4 first:pt-0">
                  <Kicker lang={lang} category={a.category} dict={dict} />
                  <h3 className="headline mt-1 text-xl leading-snug">
                    <Link href={articlePath(lang, a.slug)} className="after:absolute after:inset-0 after:content-[''] group-hover:text-crimson">
                      {a.title}
                    </Link>
                  </h3>
                  <Byline article={a} lang={lang} dict={dict} />
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Byline({ article, lang, dict }: { article: Article; lang: Locale; dict: Dictionary }) {
  return (
    <p className="mt-3 text-[0.8125rem] text-slate">
      {article.author ? (
        <span className="font-semibold text-ink">
          {fill(dict.ui.by, { author: article.author })}
        </span>
      ) : null}
      <TimeAgo iso={article.publishedAt} lang={lang} className="ml-3" />
    </p>
  );
}
