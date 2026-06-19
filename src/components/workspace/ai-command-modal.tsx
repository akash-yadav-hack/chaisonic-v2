"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Sparkles, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app.store";

export function AiCommandModal() {
  const queryClient = useQueryClient();
  const isAiCommandOpen = useAppStore((state) => state.isAiCommandOpen);
  const setIsAiCommandOpen = useAppStore((state) => state.setIsAiCommandOpen);

  const [aiPrompt, setAiPrompt] = useState("");
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  if (!isAiCommandOpen) return null;

  const handleAiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;

    setIsAiLoading(true);
    setAiResult(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt: aiPrompt }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to execute AI command");
      }

      const data = await response.json();
      setAiResult(data.result);
      toast.success("AI Command executed successfully!");
      // Invalidate queries so that mail and calendar lists automatically refresh
      queryClient.invalidateQueries();
    } catch (err) {
      console.error(err);
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong running the AI agent";
      toast.error(message);
      setAiResult(`Error: ${message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-background/80 backdrop-blur-sm p-4 pt-24">
      {/* Click background to close */}
      <button
        type="button"
        className="fixed inset-0 w-full h-full cursor-default bg-transparent"
        onClick={() => setIsAiCommandOpen(false)}
        tabIndex={-1}
      />

      <div className="relative w-full max-w-xl rounded-2xl border border-border bg-popover/95 shadow-2xl overflow-hidden backdrop-blur-xl transition-all duration-300">
        <form onSubmit={handleAiSubmit} className="flex flex-col">
          {/* Header / Input Field */}
          <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
            <Sparkles
              className={`h-5 w-5 ${isAiLoading ? "text-primary animate-spin" : "text-primary"}`}
            />
            <input
              type="text"
              placeholder="Ask Chaisonic AI (e.g., 'Draft an email to john@domain.com about sync details')"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground py-1"
              disabled={isAiLoading}
            />
            <button
              type="button"
              onClick={() => setIsAiCommandOpen(false)}
              className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Progress logs & glowing loading state */}
          {isAiLoading && (
            <div className="p-4 bg-muted/10 border-b border-border/40 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="h-1.5 w-1.5 rounded-full bg-primary animate-ping" />
                <span>
                  Executing intelligent agent workflow using Corsair...
                </span>
              </div>
              <div className="text-xs font-mono text-muted-foreground flex flex-col gap-1 mt-1">
                <span>
                  &gt; Connecting to Corsair local server on port 3001
                </span>
                <span>
                  &gt; Loading OAuth tokens &amp; scoped integrations...
                </span>
                <span>
                  &gt; Analyzing command context: &quot;{aiPrompt}&quot;
                </span>
              </div>
              <div className="h-0.5 w-full bg-muted overflow-hidden rounded mt-2 relative">
                <div className="absolute top-0 bottom-0 left-0 w-1/3 bg-gradient-to-r from-primary to-primary/80 rounded animate-shimmer" />
              </div>
            </div>
          )}

          {/* AI response report */}
          {aiResult && (
            <div className="max-h-[300px] overflow-y-auto border-b border-border p-4 bg-muted/20">
              <div className="text-xs font-semibold uppercase tracking-wider text-primary mb-2 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                AI Agent Report
              </div>
              <div className="text-sm leading-relaxed text-foreground whitespace-pre-wrap font-sans">
                {aiResult}
              </div>
            </div>
          )}

          {/* Suggested instructions when not loading & no results */}
          {!isAiLoading && !aiResult && (
            <div className="p-4 border-b border-border bg-muted/10">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                Suggested Instructions
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {[
                  {
                    text: "Draft an email to dev@corsair.dev about progress update",
                    icon: "📧",
                  },
                  {
                    text: "Schedule a sync tomorrow at 3 PM about roadmap",
                    icon: "📅",
                  },
                  {
                    text: "Check my inbox for emails containing 'Chaisonic'",
                    icon: "🔍",
                  },
                  { text: "Find meetings for next Monday", icon: "🗓️" },
                ].map((item) => (
                  <button
                    key={item.text}
                    type="button"
                    onClick={() => setAiPrompt(item.text)}
                    className="flex items-center gap-2 rounded-lg border border-border bg-popover px-3 py-2 text-left text-xs text-muted-foreground hover:border-primary/30 hover:bg-primary/5 hover:text-foreground transition-all duration-200"
                  >
                    <span>{item.icon}</span>
                    <span className="truncate">{item.text}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Footer status bar */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-popover text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <span>MCP Core: Online</span>
            </div>
            <div className="flex items-center gap-3">
              <span>Gmail Active</span>
              <span>Calendar Active</span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
