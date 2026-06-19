"use client";

import { Mail, Trash2, Archive, Tag, Clock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

interface EmailPreviewCardProps {
  messageId: string;
  from: string;
  to?: string;
  subject: string;
  snippet: string;
  body?: string;
  date: string;
  labelIds?: string[];
  labelNames?: string[];
  isUnread?: boolean;
  hasAttachments?: boolean;
}

export function EmailPreviewCard({
  messageId,
  from,
  to,
  subject,
  snippet,
  body,
  date,
  labelIds = [],
  labelNames = [],
  isUnread = false,
  hasAttachments = false,
}: EmailPreviewCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const formatDate = (dateStr: string) => {
    try {
      const timestamp = parseInt(dateStr);
      const date = new Date(timestamp);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;

      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto my-4 overflow-hidden rounded-lg border border-border bg-card shadow-sm hover:shadow-md transition-all duration-200">
      {/* Header */}
      <div className="bg-gradient-to-r from-muted/50 to-muted/30 p-4 border-b border-border">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            {/* From */}
            <div className="flex items-center gap-2 mb-2">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Mail className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{from}</p>
                <p className="text-xs text-muted-foreground">{formatDate(date)}</p>
              </div>
            </div>

            {/* Subject */}
            <div className="mt-3">
              <h3
                className={`text-base font-bold text-foreground line-clamp-2 cursor-pointer hover:text-primary transition-colors ${
                  isUnread ? "font-extrabold" : ""
                }`}
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {subject}
              </h3>
            </div>
          </div>

          {/* Status indicators */}
          <div className="flex flex-col items-end gap-1">
            {isUnread && (
              <span className="inline-block h-2 w-2 rounded-full bg-blue-500" title="Unread" />
            )}
            {hasAttachments && <div className="text-xs text-muted-foreground">📎</div>}
          </div>
        </div>
      </div>

      {/* Snippet */}
      {!isExpanded && (
        <div className="px-4 py-3 border-b border-border/50">
          <p className="text-sm text-muted-foreground line-clamp-2 hover:line-clamp-none cursor-pointer">
            {snippet}
          </p>
        </div>
      )}

      {/* Expanded body */}
      {isExpanded && body && (
        <div className="px-4 py-4 bg-background border-b border-border/50 max-h-64 overflow-y-auto">
          <div className="text-sm text-foreground whitespace-pre-wrap break-words font-mono bg-muted/30 p-3 rounded">
            {body.substring(0, 500)}
            {body.length > 500 && (
              <div className="mt-2 text-xs text-muted-foreground italic">... (truncated)</div>
            )}
          </div>
        </div>
      )}

      {/* Labels */}
      {labelNames && labelNames.length > 0 && (
        <div className="px-4 py-3 border-b border-border/50 flex flex-wrap gap-1.5">
          {labelNames.map((label) => (
            <span
              key={label}
              className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-primary/10 text-primary border border-primary/20"
            >
              <Tag className="h-3 w-3" />
              {label}
            </span>
          ))}
        </div>
      )}

      {/* Additional info */}
      {isExpanded && (
        <div className="px-4 py-3 bg-muted/20 border-b border-border/50 text-xs text-muted-foreground space-y-1">
          {to && (
            <div>
              <span className="font-semibold">To:</span> {to}
            </div>
          )}
          <div>
            <span className="font-semibold">Message ID:</span>{" "}
            <code className="bg-background px-1 py-0.5 rounded text-[10px]">{messageId}</code>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="px-4 py-3 bg-muted/10 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="text-xs h-8"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? "Collapse" : "Expand"}
        </Button>

        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            title="Archive"
          >
            <Archive className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Expand hint */}
      {!isExpanded && (
        <div className="px-4 py-2 text-center text-xs text-muted-foreground/60 bg-background/50 hover:bg-background cursor-pointer">
          Click to expand full email
        </div>
      )}
    </div>
  );
}
