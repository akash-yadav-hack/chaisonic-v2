"use client";

import { Settings, Tag, MoreVertical, Plus } from "lucide-react";
import { useState } from "react";
import { useLabels } from "@/tanstack/queries/mail.query";
import { useAppStore } from "@/stores/app.store";
import { SettingsModal } from "./settings-modal";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { GmailLabel } from "@/types";

interface MailSplitSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function MailSplitSidebar({
  activeTab,
  onTabChange,
}: MailSplitSidebarProps) {
  const { data: labels, isLoading } = useLabels();
  const setIsComposeOpen = useAppStore((state) => state.setIsComposeOpen);

  const [showSettings, setShowSettings] = useState(false);
  const [showMoreLabels, setShowMoreLabels] = useState(false);

  const gmailLabels = (labels || []) as GmailLabel[];

  // Filter labels to show only main ones in order: INBOX, VIP, IMPORTANT, NEWSLETTER, SENT, ARCHIVE, SPAM
  const mainLabelNames = [
    "INBOX",
    "VIP",
    "IMPORTANT",
    "NEWSLETTER",
    "SENT",
    "ARCHIVE",
    "SPAM",
  ];
  const mainLabels = mainLabelNames
    .map((name) =>
      gmailLabels.find((label) => label.data.name.toUpperCase() === name),
    )
    .filter((label): label is GmailLabel => label !== undefined);
  const additionalLabels = gmailLabels.filter(
    (label) => !mainLabelNames.includes(label.data.name.toUpperCase()),
  );

  return (
    <>
      <div className="flex w-full flex-col bg-card/40 border-r border-border md:w-56 shrink-0 h-full">
        {/* Top Section: Actionable Area */}
        <div className="border-b p-3">
          <Button
            onClick={() => setIsComposeOpen(true)}
            className="w-full justify-center gap-2 font-medium bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Compose</span>
          </Button>
        </div>

        {/* Middle Section: Navigation & Labels (Scrolls cleanly if content overflows) */}
        <div className="flex-1 overflow-y-auto space-y-4 p-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-[10px] font-semibold tracking-wider uppercase text-muted-foreground/70">
                Gmail Labels
              </span>
              <div className="flex items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-foreground"
                  title="Labels"
                >
                  <Tag className="h-3.5 w-3.5" />
                </Button>
                {additionalLabels.length > 0 && (
                  <Popover
                    open={showMoreLabels}
                    onOpenChange={setShowMoreLabels}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground"
                        title="More labels"
                      >
                        <MoreVertical className="h-3.5 w-3.5" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-56 p-1.5"
                      align="start"
                      side="right"
                    >
                      <div className="space-y-0.5">
                        {additionalLabels.map((label) => {
                          const isActive = activeTab.toUpperCase() === label.data.name.toUpperCase();
                          const unreadCount = label.data.threadsUnread || 0;
                          return (
                            <Button
                              key={label.id}
                              variant={isActive ? "default" : "ghost"}
                              onClick={() => {
                                onTabChange(label.data.name.toUpperCase());
                                setShowMoreLabels(false);
                              }}
                              className="w-full justify-between gap-3 px-2.5 h-9 font-medium text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Tag className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">
                                  {label.data.name}
                                </span>
                              </div>
                              {unreadCount > 0 && (
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${isActive
                                    ? "bg-primary-foreground/20 text-primary-foreground"
                                    : "bg-muted text-muted-foreground border border-border/40"
                                    }`}
                                >
                                  {unreadCount}
                                </span>
                              )}
                            </Button>
                          );
                        })}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            </div>

            <div className="space-y-0.5">
              {isLoading ? (
                <div className="space-y-1 px-1">
                  <div className="h-8 w-full animate-pulse rounded bg-muted/40" />
                  <div className="h-8 w-full animate-pulse rounded bg-muted/40" />
                  <div className="h-8 w-full animate-pulse rounded bg-muted/40" />
                  <div className="h-8 w-full animate-pulse rounded bg-muted/40" />
                </div>
              ) : mainLabels.length === 0 ? (
                <div className="px-2.5 py-2 text-xs text-muted-foreground italic">
                  No labels found
                </div>
              ) : (
                mainLabels.map((label) => {
                  const isActive = activeTab.toUpperCase() === label.data.name.toUpperCase();
                  const unreadCount = label.data.threadsUnread || 0;
                  return (
                    <Button
                      key={label.id}
                      variant={isActive ? "default" : "ghost"}
                      onClick={() => onTabChange(label.data.name.toUpperCase())}
                      className="w-full justify-between gap-3 px-2.5 h-9 font-medium text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Tag className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{label.data.name}</span>
                      </div>
                      {unreadCount > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${isActive
                            ? "bg-primary-foreground/20 text-primary-foreground"
                            : "bg-muted text-muted-foreground border border-border/40"
                            }`}
                        >
                          {unreadCount}
                        </span>
                      )}
                    </Button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Bottom Section: Utility Items */}
        <div className="p-2 border-t border-border">
          <Button
            variant="ghost"
            onClick={() => setShowSettings(true)}
            className="w-full justify-start gap-2 px-2.5 h-9 font-medium text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50"
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>Settings</span>
          </Button>
        </div>
      </div>

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
      />
    </>
  );
}
