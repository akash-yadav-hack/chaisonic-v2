"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useThreadsRealtime } from "@/hooks/useThreadsRealtime";
import { useUserStore } from "@/stores/user.store";
import { useArchiveMutation, useThreads } from "@/tanstack/queries/mail.query";
import type { Thread } from "@/types";
import { ContextPane } from "./context-pane";
import { MailSplitSidebar } from "./mail-split-sidebar";
import { ThreadStream } from "./thread-stream";

export function MailView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const archiveMutation = useArchiveMutation();

  const user = useUserStore((state) => state.user);
  const [searchQuery, setSearchQuery] = useState("");

  // Hook up real-time socket events for multi-tenant streaming mutations
  useThreadsRealtime(user?.id);

  // Parse and validate URL-driven parameters
  const labelId = searchParams.get("tab") ?? "INBOX";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const selectedThreadId = searchParams.get("threadId");

  // Fetch threads for the selected label
  const {
    data: threads = [],
    pagination,
    isLoading,
  } = useThreads(labelId, page);

  // Core helper to modify URL state without dropping existing context variables
  const updateSearchParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) params.delete(key);
      else params.set(key, value);
    });
    router.push(`/mail?${params.toString()}`);
  };

  // Local lookahead filter computed dynamically on top of current cache segment rows
  const filteredThreads = threads.filter((t: Thread) => {
    if (!searchQuery.trim()) return true;

    const queryStr = searchQuery.toLowerCase();
    return (
      t.subject.toLowerCase().includes(queryStr) ||
      t.from.toLowerCase().includes(queryStr) ||
      t.snippet.toLowerCase().includes(queryStr)
    );
  });

  // Locate the actively highlighted conversation data card using the URL key anchor token pointer
  const selectedThread =
    filteredThreads.find((t) => t.threadId === selectedThreadId) ||
    filteredThreads[0];

  const handleSelectThread = (index: number) => {
    const threadId = filteredThreads[index]?.threadId;
    if (threadId) updateSearchParams({ threadId });
  };

  const handleTabChange = (tab: string) => {
    updateSearchParams({ tab, page: "1", threadId: null });
  };

  const handleNextPage = () => {
    if (pagination?.hasNextPage) {
      updateSearchParams({ page: String(page + 1), threadId: null });
    }
  };

  const handlePrevPage = () => {
    if (page > 1) {
      updateSearchParams({ page: String(page - 1), threadId: null });
    }
  };

  // Archive mutation processing action loop bindings
  const handleArchive = () => {
    if (!selectedThread) return;
    const threadId = selectedThread.threadId;

    archiveMutation.mutate(
      { threadId, isArchived: true },
      {
        onSuccess: () => {
          toast("Conversation archived", {
            action: {
              label: "Undo",
              onClick: () =>
                archiveMutation.mutate({ threadId, isArchived: false }),
            },
          });
        },
      },
    );
  };

  const handleBatchArchive = () => {
    const ids = filteredThreads.map((t) => t.threadId);
    if (ids.length === 0) return;

    ids.forEach((threadId) =>
      archiveMutation.mutate({ threadId, isArchived: true }),
    );

    toast.success(`Batch archived ${ids.length} conversations`, {
      action: {
        label: "Undo All",
        onClick: () => {
          ids.forEach((threadId) =>
            archiveMutation.mutate({ threadId, isArchived: false }),
          );
          toast.success("Batch archive undone");
        },
      },
    });
  };

  // Snoozed count would come from a dedicated "SNOOZED" label query if needed

  return (
    <div className="grid grid-cols-1 md:grid-cols-[14rem_0.9fr_1fr] h-full w-full overflow-hidden bg-background">
      {/* Left Menu Tab Channels Panel */}
      <MailSplitSidebar activeTab={labelId} onTabChange={handleTabChange} />

      {/* Center Main Stream Content Cards List */}
      <ThreadStream
        threads={filteredThreads}
        selectedId={selectedThread?.threadId || null}
        onSelect={handleSelectThread}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onBatchArchive={handleBatchArchive}
        isLoading={isLoading}
        pagination={pagination}
        onNextPage={handleNextPage}
        onPrevPage={handlePrevPage}
      />

      {/* Right Chronological Detail Interaction View Panel */}
      <ContextPane thread={selectedThread} onArchive={handleArchive} />
    </div>
  );
}
