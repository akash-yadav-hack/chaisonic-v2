"use client";

import { CornerUpLeft } from "lucide-react";
import type { Thread } from "@/types";
import { useThreadMessage } from "@/tanstack/queries/mail.query";
import { ContextPaneHeader } from "./context-pane-header";
import { ContextPaneSummary } from "./context-pane-summary";
import { ContextPaneMessages } from "./context-pane-messages";
import { ContextPaneDraft } from "./context-pane-draft";

interface ContextPaneProps {
  thread: Thread | null | undefined;
  onArchive: () => void;
}

export function ContextPane({ thread, onArchive }: ContextPaneProps) {
  // Fetch full message details with body and attachments
  const { data: fullMessage, isLoading } = useThreadMessage(
    thread?.messageId || null,
  );

  if (!thread) {
    return (
      <div className="hidden flex-col items-center justify-center flex-1 bg-card/10 md:flex p-8 text-muted-foreground italic text-center">
        <CornerUpLeft className="h-10 w-10 mb-3 text-muted-foreground/40" />
        <p className="text-sm font-semibold">No thread selected</p>
        <p className="text-xs text-muted-foreground mt-0.5 max-w-[200px]">
          Highlight a conversation from the feed to view its summary and
          details.
        </p>
      </div>
    );
  }

  return (
    <div className="hidden flex-col bg-card/5 md:flex w-full overflow-hidden border-l border-border h-full">
      <ContextPaneHeader thread={thread} onArchive={onArchive} fullMessage={fullMessage} />
      <ContextPaneSummary thread={thread} fullMessage={fullMessage} />
      <ContextPaneMessages
        thread={thread}
        fullMessage={fullMessage}
        isLoading={isLoading}
      />
      <ContextPaneDraft
        thread={thread}
        fullMessage={fullMessage}
        onSmartReply={() => {}}
      />
    </div>
  );
}
