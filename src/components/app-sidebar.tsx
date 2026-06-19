"use client";

import { Calendar as CalendarIcon, Home } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { AIAssistantIcon, GCalendar, GmailIcon } from "@/components/icons/google-icons";
import { Logo } from "@/components/logo";
import { NavUser } from "@/components/nav-user";
import { useSession } from "@/tanstack/queries/session.query";
import { RiHomeSmile2Line } from "react-icons/ri";

interface AppSidebarProps {
  onToggleChat?: () => void;
}

export function AppSidebar({ onToggleChat }: AppSidebarProps) {
  const { data: session } = useSession();

  const navMain = [
    {
      title: "Dashboard",
      url: "/",
      icon: RiHomeSmile2Line,
    },
    {
      title: "Mail",
      url: "/mail",
      icon: GmailIcon,
    },
    {
      title: "Calendar",
      url: "/calendar",
      icon: GCalendar,
    },
  ];

  const user = {
    name: session?.userEmail.split("@")[0] || "User",
    email: session?.userEmail || "",
    avatar: "",
  };

  return (
    <div className="w-16 bg-card flex flex-col items-center gap-4 py-4 px-2 h-full">
      {/* Logo */}
      <Logo width={40} height={28} className="text-primary mt-2" />

      {/* Navigation */}
      <div className="flex flex-col gap-2 pt-3 border-t">
        {navMain.map((item) => {
          const Icon = item.icon;
          return (
            <Button
              key={item.url}
              variant="ghost"
              size="icon-lg"
              asChild
              title={item.title}
            >
              <Link href={item.url}>
                <Icon className="size-6" />
              </Link>
            </Button>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 border-t pt-2 animate-pulse">
        <Button
          variant="ghost"
          size="icon-lg"
          onClick={() => onToggleChat?.()}
          title="AI Chat"
        >
          <AIAssistantIcon className="size-7" />
        </Button>
      </div>

      {/* User */}
      <div className="mt-auto border-t pt-3">
        <NavUser user={user} />
      </div>
    </div>
  );
}
