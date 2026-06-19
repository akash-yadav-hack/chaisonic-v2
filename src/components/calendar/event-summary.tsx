"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { useGenerateEventSummaryMutation } from "@/tanstack/queries/calendar.query";
import type { GoogleCalendarEvent } from "@/types";

interface EventSummaryProps {
  event: GoogleCalendarEvent;
}

export function EventSummary({ event }: EventSummaryProps) {
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const { mutate: generateSummary, isPending } = useGenerateEventSummaryMutation();

  const handleGenerateSummary = () => {
    generateSummary(
      {
        title: event.summary,
        description: event.description,
        attendees: event.attendees,
      },
      {
        onSuccess: (response) => {
          setSummary(response.data);
          setExpanded(true);
        },
      }
    );
  };

  if (!summary && !isPending) {
    return (
      <Button
        onClick={handleGenerateSummary}
        variant="ghost"
        size="sm"
        className="w-full justify-start text-left transition-all duration-200 hover:bg-primary/10"
      >
        <Sparkles className="h-4 w-4 mr-2 text-yellow-500" />
        <span className="text-sm">Generate AI Summary</span>
      </Button>
    );
  }

  if (isPending) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Generating summary...
      </div>
    );
  }

  return (
    <div className="border-t border-border pt-4 mt-4">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 w-full text-left transition-all duration-200 hover:text-primary"
      >
        <Sparkles className="h-4 w-4 text-yellow-500 flex-shrink-0" />
        <span className="text-sm font-semibold">AI Summary</span>
        {expanded ? (
          <ChevronUp className="h-4 w-4 ml-auto flex-shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 ml-auto flex-shrink-0" />
        )}
      </button>

      {expanded && summary && (
        <div className="mt-3 space-y-3 text-sm">
          {/* Summary */}
          {summary.summary && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">
                Overview
              </p>
              <p className="text-foreground">{summary.summary}</p>
            </div>
          )}

          {/* Key Points */}
          {summary.keyPoints && summary.keyPoints.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">
                Key Points
              </p>
              <ul className="space-y-1">
                {summary.keyPoints.map((point: string, i: number) => (
                  <li key={i} className="flex gap-2 text-foreground">
                    <span className="text-primary">•</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Agenda */}
          {summary.agenda && summary.agenda.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">
                Agenda
              </p>
              <ol className="space-y-1">
                {summary.agenda.map((item: string, i: number) => (
                  <li key={i} className="flex gap-2 text-foreground">
                    <span className="text-primary">{i + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Deadlines */}
          {summary.deadlines && summary.deadlines.length > 0 && (
            <div className="bg-red-500/10 border border-red-200 rounded p-2">
              <p className="text-xs font-semibold text-red-700 uppercase mb-1">
                Deadlines
              </p>
              <ul className="space-y-1">
                {summary.deadlines.map((deadline: string, i: number) => (
                  <li key={i} className="flex gap-2 text-red-700 text-sm">
                    <span>⏰</span>
                    <span>{deadline}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Prep Notes */}
          {summary.prepNotes && summary.prepNotes.length > 0 && (
            <div className="bg-blue-500/10 border border-blue-200 rounded p-2">
              <p className="text-xs font-semibold text-blue-700 uppercase mb-1">
                Prep Notes
              </p>
              <ul className="space-y-1">
                {summary.prepNotes.map((note: string, i: number) => (
                  <li key={i} className="flex gap-2 text-blue-700 text-sm">
                    <span>📝</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
