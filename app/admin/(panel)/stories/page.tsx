import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CATEGORY_ICONS, storiesHref } from "@/components/admin/admin-pages";
import type { DeleteStoryStrings } from "@/components/admin/delete-story";
import { LoadError } from "@/components/admin/load-error";
import { StoryRow } from "@/components/admin/story-row";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { categoryLabels } from "@/lib/admin/dashboard";
import { requireAdmin } from "@/lib/admin/guard";
import { loadStories } from "@/lib/admin/load";
import { CATEGORIES, type Category } from "@/lib/i18n";
import { getNewsroomStrings } from "@/lib/newsroom/strings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Published stories" };

function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

export default async function StoriesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const { section: raw } = await searchParams;
  const section = isCategory(raw) ? raw : undefined;

  const loaded = await loadStories();
  if (!loaded) return <LoadError />;
  const { posts, now } = loaded;

  const labels = categoryLabels();
  const strings = getNewsroomStrings("en");
  // Only what the delete dialog shows is sent to the browser.
  const deleteStrings: DeleteStoryStrings = {
    delete: strings.delete,
    deleteTitle: strings.deleteTitle,
    deleteDescription: strings.deleteDescription,
    cancel: strings.cancel,
    deleting: strings.deleting,
    deleteFailed: strings.deleteFailed,
  };
  const shown = section ? posts.filter((p) => p.category === section) : posts;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{section ? labels[section] : strings.yourStories}</CardTitle>
        <CardDescription>
          {shown.length} {shown.length === 1 ? "story" : "stories"}
          {section ? ` in ${labels[section]}` : ""}. Deleting a story takes it off the site straight away.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <nav aria-label="Filter by section" className="flex flex-wrap gap-2">
          <FilterLink href={storiesHref()} active={!section} label="All" count={posts.length} />
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c];
            return (
              <FilterLink
                key={c}
                href={storiesHref(c)}
                active={section === c}
                label={labels[c]}
                count={posts.filter((p) => p.category === c).length}
                icon={<Icon aria-hidden />}
              />
            );
          })}
        </nav>
        {shown.length ? (
          <ul className="divide-y overflow-hidden rounded-lg border">
            {shown.map((post) => (
              <StoryRow key={post.id} post={post} categoryLabel={labels[post.category]} deleteStrings={deleteStrings} now={now} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-12 text-center">
            <p className="text-sm text-muted-foreground">{section ? `No ${labels[section]} stories yet.` : strings.noStories}</p>
            <Button asChild size="sm">
              <Link href="/admin/publish">Write a story</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface FilterLinkProps {
  href: string;
  active: boolean;
  label: string;
  count: number;
  icon?: ReactNode;
}

function FilterLink({ href, active, label, count, icon }: FilterLinkProps) {
  return (
    <Button asChild size="sm" variant={active ? "secondary" : "ghost"} className={active ? "" : "text-muted-foreground"}>
      <Link href={href} aria-current={active ? "page" : undefined}>
        {icon}
        {label}
        <span className="text-xs tabular-nums opacity-70">{count}</span>
      </Link>
    </Button>
  );
}
