"use client";

import { Sparkles } from "lucide-react";
import type { Thread } from "@/types";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../ui/accordion";

interface ContextPaneSummaryProps {
  thread: Thread;
  fullMessage?: any;
}

export function ContextPaneSummary({ thread, fullMessage }: ContextPaneSummaryProps) {
  const aiSummary = fullMessage?.metadata?.aiSummary;

  if (!aiSummary) {
    return null;
  }

  return (
    <div className="flex-none border-b bg-secondary/50 border-border">
      <Accordion type="single" collapsible>
        <AccordionItem value="summary" className="border-none">
          <AccordionTrigger className="px-4 py-2.5 hover:no-underline">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary">
              <Sparkles className="h-4 w-4" />
              <span>Summary</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed">
            {aiSummary.split("\n").map((line: string, idx: number) => (
              <p key={`${idx}-${line.slice(0, 10)}`} className="mb-2">
                {line}
              </p>
            ))}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
