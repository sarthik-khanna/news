"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ExternalLink, LogOut } from "lucide-react";
import { signOut } from "@/app/admin/actions";
import { ADMIN_PAGES, CATEGORY_ICONS, storiesHref } from "@/components/admin/admin-pages";
import { AdminBrand } from "@/components/admin/brand";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { CATEGORIES, type Category } from "@/lib/i18n";

interface AdminSidebarProps {
  email: string;
  counts: Record<Category, number>;
  categoryLabels: Record<Category, string>;
}

export function AdminSidebar({ email, counts, categoryLabels }: AdminSidebarProps) {
  const pathname = usePathname();
  const section = useSearchParams().get("section");
  const { isMobile, setOpenMobile } = useSidebar();
  // On phones the sidebar is a sheet: close it once a link is chosen.
  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="hover:bg-transparent">
              <Link href="/admin" onClick={closeOnMobile} aria-label="Taran Updates admin: overview">
                <AdminBrand className="gap-3" nameClassName="text-lg group-data-[collapsible=icon]:hidden" />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Newsroom</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {ADMIN_PAGES.map(({ href, title, icon: Icon }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton asChild tooltip={title} isActive={pathname === href && !(href === "/admin/stories" && section)}>
                    <Link href={href} onClick={closeOnMobile}>
                      <Icon aria-hidden />
                      <span>{title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Sections</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category];
                const label = categoryLabels[category];
                return (
                  <SidebarMenuItem key={category}>
                    <SidebarMenuButton asChild tooltip={`${label} (${counts[category]})`} isActive={pathname === "/admin/stories" && section === category}>
                      <Link href={storiesHref(category)} onClick={closeOnMobile}>
                        <Icon aria-hidden />
                        <span>{label}</span>
                      </Link>
                    </SidebarMenuButton>
                    <SidebarMenuBadge aria-label={`${counts[category]} stories`}>{counts[category]}</SidebarMenuBadge>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="View site" size="sm">
                  <a href="/" target="_blank" rel="noreferrer">
                    <ExternalLink aria-hidden />
                    <span>View site</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-2 rounded-md p-1 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:p-0">
            <Avatar className="size-8 rounded-lg">
              <AvatarFallback className="rounded-lg bg-primary/15 font-semibold text-primary uppercase">{email.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="grid min-w-0 flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
              <span className="truncate font-medium">Admin</span>
              <span className="truncate text-xs text-muted-foreground" title={email}>
                {email}
              </span>
            </div>
            <form action={signOut}>
              <SidebarMenuButton type="submit" size="sm" tooltip="Sign out" aria-label="Sign out" className="size-8 justify-center p-0">
                <LogOut aria-hidden />
              </SidebarMenuButton>
            </form>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
