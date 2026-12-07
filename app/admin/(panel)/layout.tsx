import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { requireAdmin } from "@/lib/admin/guard";
import { categoryLabels, summarize } from "@/lib/admin/dashboard";
import { loadStories } from "@/lib/admin/load";
import type { Category } from "@/lib/i18n";

/** Set by the sidebar itself when it is opened or collapsed. */
const SIDEBAR_COOKIE = "sidebar_state";

async function sectionCounts(): Promise<Record<Category, number>> {
  // On a database error the page itself shows the problem; the sidebar just shows zeroes.
  // listPosts is cached per request, so the page's own load doesn't query again.
  const loaded = await loadStories();
  return summarize(loaded?.posts ?? []).byCategory;
}

/** Dashboard shell: collapsible sidebar on the left, page header and content on the right. */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const [cookieStore, counts] = await Promise.all([cookies(), sectionCounts()]);
  return (
    <SidebarProvider defaultOpen={cookieStore.get(SIDEBAR_COOKIE)?.value !== "false"}>
      <AdminSidebar email={admin.email} counts={counts} categoryLabels={categoryLabels()} />
      <SidebarInset className="min-w-0">
        <AdminHeader />
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
