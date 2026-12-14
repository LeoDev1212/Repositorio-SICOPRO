"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Construction } from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  useSidebar,
} from "@/components/ui/sidebar";
import { NAV_ITEMS } from "@/lib/nav";

export function AppSidebar() {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const { me, loading } = useAuth();
  const items = me ? NAV_ITEMS.filter((item) => item.roles.includes(me.role)) : [];

  return (
    <Sidebar collapsible="offcanvas">
      <div className="relative flex min-h-full flex-1 flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          <span className="sidebar-bubble absolute -right-16 top-20 size-48 rounded-full bg-sidebar-primary/10 blur-3xl" />
          <span className="sidebar-bubble sidebar-bubble-delayed absolute -bottom-12 -left-16 size-56 rounded-full border border-sidebar-primary/10" />
        </div>
        <SidebarHeader className="relative z-10 border-b border-sidebar-border px-4 pb-5 pt-5">
          <div className="flex items-center gap-3 px-1 py-1">
            <div className="relative grid size-10 shrink-0 place-items-center rounded-2xl bg-sidebar-primary font-heading text-lg font-bold text-sidebar-primary-foreground shadow-lg shadow-sidebar-primary/15">
              <Construction className="size-5" aria-hidden="true" />
              <span className="absolute -bottom-1 -right-1 size-2 rounded-full border border-sidebar bg-sidebar-foreground/70" />
            </div>
            <div className="flex min-w-0 flex-col gap-1 leading-none group-data-[collapsible=icon]:hidden">
              <span className="font-mono text-[10px] uppercase text-sidebar-primary">SICOPRO / OBRA</span>
              <span className="truncate text-sm font-semibold text-sidebar-foreground">Gestión de contratos</span>
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent className="relative z-10">
          <SidebarGroup className="px-2 py-3">
            <SidebarGroupLabel className="px-4 font-mono text-[10px] uppercase text-sidebar-foreground/50">
              Módulos
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1.5">
                {loading
                  ? Array.from({ length: 5 }).map((_, index) => (
                      <SidebarMenuItem key={index}>
                        <SidebarMenuSkeleton showIcon />
                      </SidebarMenuItem>
                    ))
                  : items.map((item) => (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          render={
                            <Link
                              href={item.href}
                              onClick={() => isMobile && setOpenMobile(false)}
                            />
                          }
                          isActive={pathname === item.href || pathname.startsWith(`${item.href}/`)}
                          tooltip={item.title}
                          className="h-11 rounded-full px-4 text-sidebar-foreground/75 transition-all duration-200 motion-safe:hover:translate-x-0.5 hover:text-sidebar-foreground data-[active=true]:bg-sidebar-primary data-[active=true]:font-semibold data-[active=true]:text-sidebar-primary-foreground data-[active=true]:shadow-md data-[active=true]:shadow-sidebar-primary/15"
                        >
                          <item.icon />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="relative z-10 mt-auto p-0">
          <div className="border-t border-sidebar-border px-5 py-4 group-data-[collapsible=icon]:hidden">
            <p className="font-mono text-[10px] uppercase text-sidebar-foreground/45">Entorno académico</p>
            <p className="mt-1 text-xs text-sidebar-foreground/75">Control y seguimiento de obra</p>
          </div>
        </SidebarFooter>
      </div>
    </Sidebar>
  );
}
