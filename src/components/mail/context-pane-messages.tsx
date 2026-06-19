"use client";

import { Loader2 } from "lucide-react";
import type { Thread } from "@/types";
import { EmailContent } from "./email-content";
import { FileText } from "lucide-react";

interface ContextPaneMessagesProps {
  thread: Thread;
  fullMessage?: any;
  isLoading?: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}

export function ContextPaneMessages({ thread, fullMessage, isLoading }: ContextPaneMessagesProps) {
  const messagesList = fullMessage?.messages || (fullMessage ? [fullMessage] : []);

  return (
    <div className="flex-1 bg-background overflow-y-auto p-4 space-y-4">
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : messagesList.length > 0 ? (
        messagesList.map((msg: any, index: number) => {
          const senderName = msg.sender || thread.from;
          const senderDate = msg.date || thread.date;
          const hasBody = !!msg.body;

          return (
            <div key={msg.id || index} className="rounded-lg border border-border/60 bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">{senderName}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(
                      isNaN(Number(senderDate)) ? senderDate : Number(senderDate)
                    ).toLocaleDateString([], {
                      weekday: "short",
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>

              {/* Thread Info (Only show on first message to keep it clean) */}
              {index === 0 && (
                <div className="space-y-2 mb-4 pb-4 border-b border-border/40">
                  {thread.to && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-muted-foreground">To:</span>
                      <span className="text-muted-foreground">{thread.to}</span>
                    </div>
                  )}
                  {thread.subject && (
                    <div className="flex items-start gap-2 text-xs">
                      <span className="font-semibold text-muted-foreground shrink-0">Subject:</span>
                      <span className="text-muted-foreground">{thread.subject}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Email Body */}
              {hasBody ? (
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <EmailContent content={msg.body} />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{msg.snippet || thread.snippet}</p>
              )}

              {/* Attachments */}
              {msg.attachments && msg.attachments.length > 0 && (
                <div className="border-t border-border/50 mt-4 pt-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-3">
                    Attachments ({msg.attachments.length})
                  </p>
                  <div className="space-y-2">
                    {msg.attachments.map((att: any) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between bg-muted/30 rounded-lg p-2.5 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium truncate" title={att.filename}>
                              {att.filename}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(att.size)} • {att.mimeType}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })
      ) : (
        <div className="rounded-lg border border-border/60 bg-card p-4">
          <p className="text-sm text-muted-foreground">{thread.snippet}</p>
        </div>
      )}
    </div>
  );
}