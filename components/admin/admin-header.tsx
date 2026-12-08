"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SquarePen } from "lucide-react";
import { ADMIN_PAGES, EDIT_PAGE } from "@/components/admin/admin-pages";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

/** Top bar of every dashboard page: sidebar toggle, page title and the main action. */
export function AdminHeader() {
  const pathname = usePathname();
  const page = ADMIN_PAGES.find((p) => p.href === pathname) ?? ADMIN_PAGES[0];
  const title = EDIT_PAGE.test(pathname) ? "Edit story" : page.title;

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur md:rounded-t-xl">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4" />
      <p className="truncate text-base font-medium">{title}</p>
      {pathname !== "/admin/publish" ? (
        <Button asChild size="sm" className="ml-auto">
          <Link href="/admin/publish">
            <SquarePen aria-hidden />
            <span className="hidden sm:inline">Write a story</span>
            <span className="sm:hidden">Write</span>
          </Link>
        </Button>
      ) : null}
    </header>
  );
}
