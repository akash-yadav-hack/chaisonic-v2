"use client";

import { useState } from "react";
import { AlertCircle, Clock, TrendingUp, BarChart3, Loader2, Sparkles, Zap, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCalendarInsights } from "@/tanstack/queries/calendar.query";
import type { CalendarInsights } from "@/server/actions/calendar-insights";

const BURNOUT_STYLE_MAP = {
  low: "border-border bg-muted/40 text-muted-foreground",
  medium: "border-amber-500/20 bg-amber-500/5 text-amber-600 dark:text-amber-400",
  high: "border-destructive/20 bg-destructive/5 text-destructive",
} as const;

export function CalendarInsightsWidget() {
  const { data: insights, isLoading, error } = useCalendarInsights();
  const [activeTab, setActiveTab] = useState("overview");

  if (isLoading) {
    return (
      <Card className="w-full border border-border bg-card/40 backdrop-blur-xs shadow-none">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <div className="text-center space-y-1">
            <p className="text-xs font-medium text-foreground">Analyzing Workspace Health...</p>
            <p className="text-[11px] text-muted-foreground">Parsing calendar nodes and load vectors.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !insights) {
    return (
      <Card className="w-full border border-destructive bg-destructive/5 shadow-none">
        <CardContent className="flex items-center gap-3 py-4 text-xs text-destructive font-medium">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>Failed to sync with workspace analytical engine benchmarks.</span>
        </CardContent>
      </Card>
    );
  }

  const healthColor =
    insights.healthScore >= 70
      ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/20"
      : insights.healthScore >= 40
        ? "text-amber-500 bg-amber-500/10 border-amber-500/20"
        : "text-destructive bg-destructive/10 border-destructive/20";

  return (
    <Card className="w-full border border-border bg-card shadow-sm overflow-hidden">
      <CardHeader className="p-4 pb-3 border-b border-border bg-muted/20">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-primary shrink-0" />
              Intelligence Engine
            </CardTitle>
            <CardDescription className="text-[11px] font-medium text-foreground/70">
              Workspace load optimization metrics
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <div className="p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 h-8 bg-muted/60 p-0.5 rounded-lg mb-4">
            <TabsTrigger value="overview" className="text-xs font-medium rounded-md">Overview</TabsTrigger>
            <TabsTrigger value="focus" className="text-xs font-medium rounded-md">Focus</TabsTrigger>
            <TabsTrigger value="tips" className="text-xs font-medium rounded-md">Tips</TabsTrigger>
          </TabsList>

          {/* Overview Section */}
          <TabsContent value="overview" className="space-y-4 outline-none mt-0">
            <div className="flex items-center justify-between p-3 border border-border rounded-xl bg-card">
              <div className="space-y-0.5">
                <span className="text-xs font-medium text-muted-foreground">Workspace Health Indicator</span>
                <p className="text-[11px] text-muted-foreground">Calculated across cognitive context limits.</p>
              </div>
              <span className={`text-sm font-bold px-2.5 py-1 rounded-md border ${healthColor}`}>
                {insights.healthScore}%
              </span>
            </div>

            {/* Analytical Metrics Tri-Grid Layout */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-muted/30 border border-border rounded-xl p-3 text-center space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground block">Meetings</span>
                <span className="text-base font-bold text-foreground tracking-tight">{insights.totalMeetings}</span>
              </div>
              <div className="bg-muted/30 border border-border rounded-xl p-3 text-center space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground block">Avg Load</span>
                <span className="text-base font-bold text-foreground tracking-tight">{insights.avgMeetingsPerDay}/d</span>
              </div>
              <div className="bg-muted/30 border border-border rounded-xl p-3 text-center space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground block">Focus Area</span>
                <span className="text-base font-bold text-foreground tracking-tight">{insights.totalFocusTime}h</span>
              </div>
            </div>

            {insights.burnoutRisk !== "low" && (
              <div className={`text-xs rounded-xl p-3.5 border leading-relaxed ${BURNOUT_STYLE_MAP[insights.burnoutRisk]}`}>
                <div className="flex gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-semibold uppercase tracking-wider text-[10px]">
                      {insights.burnoutRisk} Burnout Risk Alert
                    </div>
                    {insights.burnoutWarning && (
                      <p className="text-foreground/90 font-medium">
                        {insights.burnoutWarning}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Focus Section */}
          <TabsContent value="focus" className="space-y-3 outline-none mt-0">
            {insights.suggestedFocusBlocks.length > 0 ? (
              <div className="space-y-2">
                <div className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase px-0.5">
                  Identified deep work intervals
                </div>
                {insights.suggestedFocusBlocks.map((block, i) => (
                  <div key={i} className="bg-card border border-border rounded-xl p-3 flex items-center justify-between transition-colors hover:bg-muted/10">
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-foreground">{block.day}</p>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3 text-primary" />
                        <span>{block.time}</span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs px-2.5 border-border font-medium bg-background text-foreground hover:bg-accent"
                    >
                      Hold Hold
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground text-center py-8 italic border border-dashed border-border rounded-xl bg-muted/10">
                Context windows optimal. No focus adjustments needed.
              </div>
            )}
          </TabsContent>

          {/* Tips/Analytics Trends Section */}
          <TabsContent value="tips" className="space-y-4 outline-none mt-0">
            {insights.productivityTrends.length > 0 && (
              <div className="space-y-2">
                <div className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase flex items-center gap-1 px-0.5">
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Observed Telemetry Patterns</span>
                </div>
                <div className="space-y-2">
                  {insights.productivityTrends.map((trend, i) => (
                    <div key={i} className="text-xs text-foreground/90 flex items-start gap-2.5 bg-muted/20 border border-border p-2.5 rounded-xl leading-normal font-medium">
                      <span className="text-emerald-500 shrink-0 select-none">•</span>
                      <span>{trend}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {insights.recommendations.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-border">
                <div className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase flex items-center gap-1 px-0.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span>Prescriptive Adjustments</span>
                </div>
                <div className="space-y-2">
                  {insights.recommendations.map((rec, i) => (
                    <div key={i} className="text-xs text-foreground/90 flex items-start gap-2.5 bg-primary/[0.02] border border-border p-2.5 rounded-xl leading-normal font-medium">
                      <span className="text-primary shrink-0 select-none">→</span>
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Card>
  );
}