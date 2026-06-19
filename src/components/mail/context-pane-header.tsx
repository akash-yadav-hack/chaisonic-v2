"use client";

import type { Thread } from "@/types";
import { EmailActionButtons } from "./email-action-buttons";

interface ContextPaneHeaderProps {
  thread: Thread;
  onArchive: () => void;
  fullMessage?: any;
}

export function ContextPaneHeader({
  thread,
  onArchive,
  fullMessage,
}: ContextPaneHeaderProps) {
  return (
    <div className="flex-none bg-card/50 backdrop-blur-sm border-b border-border p-4 space-y-3">
      {/* Subject + Actions Row */}
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-base font-bold text-foreground leading-tight break-words flex-1 line-clamp-2">
          {thread.subject}
        </h1>
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Email Action Buttons */}
          <EmailActionButtons
            threadId={thread.threadId}
            fullMessage={fullMessage}
          />
        </div>
      </div>

      {/* Email Details */}
      <div className="text-sm text-muted-foreground space-y-1.5">
        <div className="flex items-center gap-2 truncate">
          <span className="font-semibold shrink-0">From:</span>
          <span className="text-foreground truncate text-xs">{thread.from || "Unknown"}</span>
        </div>
        <div className="flex items-center gap-2 justify-between">
          <span className="text-muted-foreground text-xs">To: {thread.to || "Me"}</span>
          <span className="text-foreground text-xs">
            {new Date(parseInt(thread.date)).toLocaleString([], {
              weekday: "short",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
      </div>
    </div>
  );
}
