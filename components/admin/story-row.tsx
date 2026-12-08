import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { DeleteStory, type DeleteStoryStrings } from "@/components/admin/delete-story";
import { NewsImage } from "@/components/news/client-bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { articlePath, timeAgo } from "@/lib/format";
import { DEFAULT_LOCALE, LANGUAGE_NAMES } from "@/lib/i18n";
import { postToArticle } from "@/lib/newsroom/article";
import type { NewsroomPost } from "@/lib/newsroom/schema";
import { cn } from "@/lib/utils";

interface StoryRowProps {
  post: NewsroomPost;
  categoryLabel: string;
  /** When given, the row gets a Delete button that confirms in a dialog. */
  deleteStrings?: DeleteStoryStrings;
  compact?: boolean;
  now: number;
}

/** One published story: photo, section, language, age and headline, with optional actions. */
export function StoryRow({ post, categoryLabel, deleteStrings, compact = false, now }: StoryRowProps) {
  // Readers only see English posts (Hindi and Punjabi are translations of them), so others have no page.
  const hidden = post.lang !== DEFAULT_LOCALE;
  const href = articlePath(post.lang, postToArticle(post).slug);
  const titleClass = cn("mt-1 block font-medium leading-snug", compact ? "line-clamp-1 text-sm" : "line-clamp-2 text-base");
  return (
    <li className={cn("flex gap-3", compact ? "items-center py-3" : "flex-col p-4 sm:flex-row sm:items-center sm:gap-4")}>
      <NewsImage
        src={post.image}
        alt=""
        source="Taran Updates"
        className={cn("aspect-[4/3] shrink-0 rounded-md", compact ? "w-16" : "w-full sm:w-28")}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <Badge variant="outline">{categoryLabel}</Badge>
          <span lang={post.lang}>{LANGUAGE_NAMES[post.lang].native}</span>
          {hidden ? <Badge variant="secondary">Hidden from readers</Badge> : null}
          <span aria-hidden>·</span>
          <time dateTime={post.publishedAt} title={post.publishedAt}>
            {timeAgo(post.publishedAt, "en", now)}
          </time>
          {compact ? null : (
            <>
              <span aria-hidden>·</span>
              <span>{post.author}</span>
            </>
          )}
        </div>
        {hidden ? (
          <p lang={post.lang} className={titleClass}>
            {post.title}
          </p>
        ) : (
          <Link href={href} target="_blank" lang={post.lang} className={cn(titleClass, "hover:text-primary")}>
            {post.title}
          </Link>
        )}
      </div>
      {deleteStrings ? (
        <div className="flex shrink-0 items-center gap-1">
          {hidden ? null : (
            <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
              <Link href={href} target="_blank">
                <ExternalLink aria-hidden />
                View
              </Link>
            </Button>
          )}
          <DeleteStory id={post.id} title={post.title} strings={deleteStrings} />
        </div>
      ) : null}
    </li>
  );
}
