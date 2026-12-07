import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, Languages, Newspaper, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import { CATEGORY_ICONS, storiesHref } from "@/components/admin/admin-pages";
import { LoadError } from "@/components/admin/load-error";
import { PublishingChart } from "@/components/admin/publishing-chart";
import { StoryRow } from "@/components/admin/story-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CHART_WEEKS, categoryLabels, summarize, weeklyCounts, type DashboardSummary } from "@/lib/admin/dashboard";
import { requireAdmin } from "@/lib/admin/guard";
import { loadStories } from "@/lib/admin/load";
import { formatDate, timeAgo } from "@/lib/format";
import { CATEGORIES, LANGUAGE_NAMES, LOCALES, type Category } from "@/lib/i18n";
import type { NewsroomPost } from "@/lib/newsroom/schema";

// Depends on the admin's sign-in cookie, so it is rendered for every request.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Overview" };

const RECENT_COUNT = 5;

export default async function Overview() {
  await requireAdmin();
  const loaded = await loadStories();
  if (!loaded) return <LoadError />;

  const { posts, now } = loaded;
  const summary = summarize(posts, now);
  const labels = categoryLabels();

  return (
    <>
      <StatCards summary={summary} now={now} />
      <div className="grid gap-4 md:gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Publishing activity</CardTitle>
            <CardDescription>Stories published per week over the last {CHART_WEEKS} weeks, by language</CardDescription>
          </CardHeader>
          <CardContent>
            <PublishingChart data={weeklyCounts(posts, now)} />
          </CardContent>
        </Card>
        <SectionsCard summary={summary} labels={labels} />
      </div>
      <RecentStories posts={posts.slice(0, RECENT_COUNT)} labels={labels} now={now} />
    </>
  );
}

interface StatProps {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  note: ReactNode;
}

function Stat({ label, value, icon, note }: StatProps) {
  return (
    <Card className="gap-3">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl font-semibold tabular-nums">{value}</CardTitle>
        <CardAction className="rounded-md bg-muted p-2 text-muted-foreground [&_svg]:size-4">{icon}</CardAction>
      </CardHeader>
      <CardFooter className="text-sm text-muted-foreground">{note}</CardFooter>
    </Card>
  );
}

function StatCards({ summary, now }: { summary: DashboardSummary; now: number }) {
  const sectionsUsed = CATEGORIES.filter((c) => summary.byCategory[c] > 0).length;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat
        label="Stories published"
        value={summary.total}
        icon={<Newspaper aria-hidden />}
        note={`In ${sectionsUsed} of ${CATEGORIES.length} sections`}
      />
      <Stat label="Last 7 days" value={summary.lastSevenDays} icon={<TrendingUp aria-hidden />} note="New stories this week" />
      <Stat
        label="By language"
        value={
          <span className="flex items-baseline gap-3 text-2xl">
            {LOCALES.map((lang) => (
              <span key={lang} className="flex items-baseline gap-1">
                {summary.byLang[lang]}
                <abbr title={LANGUAGE_NAMES[lang].english} className="text-xs font-medium text-muted-foreground no-underline">
                  {lang.toUpperCase()}
                </abbr>
              </span>
            ))}
          </span>
        }
        icon={<Languages aria-hidden />}
        note="English, Hindi and Punjabi editions"
      />
      <Stat
        label="Last published"
        value={summary.lastPublishedAt ? timeAgo(summary.lastPublishedAt, "en", now) : "Nothing yet"}
        icon={<CalendarClock aria-hidden />}
        note={summary.lastPublishedAt ? formatDate(summary.lastPublishedAt, "en", true) : "Your first story will show here"}
      />
    </div>
  );
}

function SectionsCard({ summary, labels }: { summary: DashboardSummary; labels: Record<Category, string> }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sections</CardTitle>
        <CardDescription>Share of your stories in each section</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-4">
          {CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category];
            const count = summary.byCategory[category];
            const share = summary.total ? Math.round((count / summary.total) * 100) : 0;
            return (
              <li key={category}>
                <Link href={storiesHref(category)} className="group grid gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="flex items-center gap-2 text-sm">
                    <Icon className="size-4 text-muted-foreground" aria-hidden />
                    <span className="font-medium group-hover:text-primary">{labels[category]}</span>
                    <Badge variant="secondary" className="ml-auto tabular-nums">
                      {count}
                    </Badge>
                    <span className="w-9 text-right text-xs text-muted-foreground tabular-nums">{share}%</span>
                  </span>
                  <Progress value={share} aria-label={`${labels[category]}: ${share}% of stories`} />
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function RecentStories({ posts, labels, now }: { posts: NewsroomPost[]; labels: Record<Category, string>; now: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent stories</CardTitle>
        <CardDescription>The latest stories published from this dashboard</CardDescription>
        <CardAction>
          <Button asChild variant="outline" size="sm">
            <Link href={storiesHref()}>
              See all
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {posts.length ? (
          <ul className="divide-y">
            {posts.map((post) => (
              <StoryRow key={post.id} post={post} categoryLabel={labels[post.category]} compact now={now} />
            ))}
          </ul>
        ) : (
          <EmptyState />
        )}
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center">
      <p className="text-sm text-muted-foreground">Nothing published yet. Your first story will be listed here.</p>
      <Button asChild size="sm">
        <Link href="/admin/publish">Write a story</Link>
      </Button>
    </div>
  );
}
