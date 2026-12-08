import { Clapperboard, Cpu, Gamepad2, LayoutDashboard, Newspaper, ScrollText, SquarePen, Trophy, type LucideIcon } from "lucide-react";
import type { Category } from "@/lib/i18n";

/** Pages of the admin dashboard, in sidebar order. Shared by the sidebar and the page header. */
export const ADMIN_PAGES = [
  { href: "/admin", title: "Overview", icon: LayoutDashboard },
  { href: "/admin/publish", title: "Write a story", icon: SquarePen },
  { href: "/admin/stories", title: "Published stories", icon: ScrollText },
] as const satisfies readonly { href: string; title: string; icon: LucideIcon }[];

export const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  news: Newspaper,
  sports: Trophy,
  entertainment: Clapperboard,
  technology: Cpu,
  "digital-play": Gamepad2,
};

/** The dashboard's list of stories, optionally narrowed to one section. */
export function storiesHref(section?: Category): string {
  return section ? `/admin/stories?section=${section}` : "/admin/stories";
}

/** The dashboard page that edits one story. */
export function editHref(id: string): string {
  return `/admin/stories/${id}/edit`;
}

/** Matches the edit page's path, which has the story's id in it. */
export const EDIT_PAGE = /^\/admin\/stories\/[^/]+\/edit$/;
