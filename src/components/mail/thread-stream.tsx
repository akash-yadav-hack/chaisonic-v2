"use client";

import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Mail,
  Search,
  Star,
} from "lucide-react";
import { getEmailPreview } from "@/lib/preview";
import { useMailStore } from "@/stores/mail.store";
import type { Thread } from "@/types";
import { EmailListItemActions } from "./email-list-item-actions";

interface PaginationInfo {
  page: number;
  limit: number;
  hasNextPage: boolean;
}

interface ThreadStreamProps {
  threads: Thread[];
  selectedId: string | null;
  onSelect: (index: number) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onBatchArchive?: () => void;
  isLoading?: boolean;
  pagination?: PaginationInfo;
  onNextPage?: () => void;
  onPrevPage?: () => void;
}

export function ThreadStream({
  threads,
  selectedId,
  onSelect,
  searchQuery,
  onSearchChange,
  onBatchArchive,
  isLoading = false,
  pagination,
  onNextPage,
  onPrevPage,
}: ThreadStreamProps) {
  const snoozedThreads = useMailStore((state) => state.snoozedThreads);

  return (
    <div className="flex w-full flex-col border-r border-border bg-card/20 overflow-hidden">
      {/* Advanced Search Input Bar */}
      <div className="flex h-14 items-center border-b border-border px-6 gap-3 shrink-0">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          id="mail-search-bar"
          type="text"
          placeholder="Search threads... (subject, sender, snippet)"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
        />

        {/* Clear Search */}
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-muted/50 transition-all"
          >
            Clear
          </button>
        )}
      </div>

      {/* Threads Stream List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1">
        {isLoading ? (
          <div className="flex h-full w-full flex-col items-center justify-center text-muted-foreground py-16">
            <Loader2 className="h-6 w-6 animate-spin text-primary mb-3" />
            <p className="text-xs text-muted-foreground font-medium">
              Fetching messages...
            </p>
          </div>
        ) : threads.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-muted-foreground py-16">
            <Mail className="h-10 w-10 mb-2 text-muted-foreground/60" />
            <p className="text-sm font-medium">Clear Inbox Zero!</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              No conversations left in this tab split.
            </p>
          </div>
        ) : (
          threads.map((thread, index) => {
            const isSelected = thread.threadId === selectedId;
            const isSnoozed = !!snoozedThreads[thread.threadId];

            return (
              <div
                key={thread.threadId}
                onClick={() => onSelect(index)}
                className={`group relative flex flex-col gap-1.5 rounded-xl p-4 cursor-pointer border transition-all text-left ${
                  isSelected
                    ? "bg-muted/60 border-border/80 text-foreground"
                    : "bg-transparent border-transparent hover:bg-muted/20 text-muted-foreground"
                }`}
              >
                {/* Visual Left highlight line for active row selection */}
                {isSelected && (
                  <div className="absolute left-0 top-3 bottom-3 w-1 rounded-r-md bg-primary" />
                )}

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="text-xs font-bold text-foreground truncate">
                      {thread.from?.split("<")[0].trim() || "Unknown"}
                    </span>
                    {isSnoozed && (
                      <Clock className="h-3 w-3 text-muted-foreground/75 shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-muted-foreground font-mono hidden sm:inline">
                      {new Date(parseInt(thread.date)).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <EmailListItemActions
                      thread={thread}
                      showOnHover={true}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-0.5">
                  <h4 className="text-xs font-semibold text-foreground truncate max-w-sm sm:max-w-md">
                    {thread.subject}
                  </h4>
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {getEmailPreview(thread.snippet || "")}
                  </p>
                </div>

                {/* Message info badge */}
                <div className="flex items-center justify-between gap-1.5 pt-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md bg-muted px-1.5 py-0.5 text-[9px] font-mono text-muted-foreground/80 border border-border/40">
                      To: {thread.to?.split("<")[0].trim() || "me"}
                    </span>

                    <span className="rounded-md bg-muted px-1.5 py-0.5 text-[9px] font-mono text-muted-foreground/80 border border-border/40">
                      ID: {thread.threadId.slice(0, 8)}
                    </span>
                  </div>

                  {thread.priority && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[9px] font-mono font-bold border ${
                        thread.priority.toUpperCase() === "HIGH"
                          ? "bg-red-500/10 text-red-500 border-red-500/20"
                          : thread.priority.toUpperCase() === "MEDIUM"
                            ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                            : "bg-slate-500/10 text-slate-400 border-slate-500/20"
                      }`}
                    >
                      {thread.priority.toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Controls */}
      {pagination && (
        <div className="flex items-center justify-between px-6 py-3 border-t border-border bg-card/50 shrink-0">
          <div className="text-xs text-muted-foreground">
            {threads.length} {threads.length === 1 ? "thread" : "threads"}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onPrevPage}
              disabled={pagination.page === 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded border border-border text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:enabled:bg-muted transition-all"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            <button
              onClick={onNextPage}
              disabled={!pagination.hasNextPage}
              title={
                !pagination.hasNextPage ? "No more emails" : "Load next page"
              }
              className="flex items-center gap-1 px-3 py-1.5 rounded border border-border text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:enabled:bg-muted transition-all"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
