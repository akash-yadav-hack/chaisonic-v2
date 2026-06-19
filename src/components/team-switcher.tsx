"use client";

import { Sparkles } from "lucide-react";
import type * as React from "react";

import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export function TeamSwitcher({
  teams,
}: {
  teams: {
    name: string;
    logo: React.ReactNode;
    plan: string;
  }[];
}) {
  const { state } = useSidebar();
  const activeTeam = teams[0];
  const isCollapsed = state === "collapsed";

  if (!activeTeam) {
    return null;
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem className="my-2">
        <div className="group relative flex h-10 w-full items-center gap-2 overflow-hidden rounded-lg transition-colors ">
          {/* Logo Section */}
          <div
            className={cn(
              "flex items-center gap-2 flex-1 transition-all duration-300 ease-in-out",
              isCollapsed &&
              "group-hover:opacity-0 group-hover:scale-90 group-hover:blur-sm",
            )}
          >
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0 shadow-sm">
              <Sparkles className="size-5" />
            </div>
            <div
              className={cn(
                "grid flex-1 text-left text-sm leading-tight transition-all duration-300",
                isCollapsed ? "opacity-0 w-0" : "opacity-100",
              )}
            >
              <span className="truncate font-bold tracking-tight text-sidebar-foreground">
                {activeTeam.name}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {activeTeam.plan}
              </span>
            </div>
          </div>

        </div>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
