"use client";

import {
  Calendar as CalendarIcon,
  Check,
  Sparkles,
} from "lucide-react";
import { useSession } from "@/tanstack/queries/session.query";
import { SyncButton } from "@/components/sync-button";
import { GCalendar, GmailIcon } from "@/components/icons/google-icons";
import { Logo } from "../logo";

export function WorkspaceDashboard() {
  const { data: session } = useSession();


  return (
    <div className="flex-1 flex flex-col p-8 overflow-y-auto bg-background text-foreground  w-full mx-auto space-y-8">

      {/* Welcome Header */}
      <header className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-16 shadow-xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(var(--primary),0.08),transparent_50%)]" />
        <div className="relative z-10 space-y-6">
          {/* Main Welcome */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex-1">
              <h1 className="bg-gradient-to-r from-primary via-primary to-primary/80 bg-clip-text text-4xl font-bold tracking-tight text-transparent mb-2">
                Welcome to Chai Sonic
              </h1>
              <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
                Your AI-powered command center for effortless email and calendar management.
                Powered by advanced AI, stay ahead of your communications with smart insights,
                intelligent replies, and seamless scheduling—all in one place.
              </p>
            </div>
          </div>

        </div>
        <Logo className="size-60 absolute -bottom-4 right-5 opacity-10" />
      </header>
      <br />
      {/* Connection Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {/* Gmail Connection Card */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-blue-500/5 to-blue-500/0 p-8 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 border border-blue-500/20">
                <GmailIcon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Gmail</h3>
                <p className="text-xs text-muted-foreground">Email Management</p>
              </div>
            </div>
            {session?.isGmailConnected && (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500/10 border border-green-500/20">
                <Check className="h-4 w-4 text-green-500" />
              </div>
            )}
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {session?.isGmailConnected
              ? "✓ Successfully connected to your Gmail account. Access your emails with AI-powered insights and smart replies."
              : "Connect your Gmail account to start managing emails with AI-powered features."}
          </p>
        </div>

        {/* Calendar Connection Card */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-red-500/5 to-red-500/0 p-8 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 border border-red-500/20">
                <GCalendar className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Calendar</h3>
                <p className="text-xs text-muted-foreground">Event Scheduling</p>
              </div>
            </div>
            {session?.isCalendarConnected && (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500/10 border border-green-500/20">
                <Check className="h-4 w-4 text-green-500" />
              </div>
            )}
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {session?.isCalendarConnected
              ? "✓ Successfully connected to your Calendar. View, manage, and get AI insights on your events."
              : "Connect your Calendar to stay organized with intelligent event management and AI summaries."}
          </p>
        </div>
      </div>

      {/* Large Sync Button */}
      <div className="flex justify-center pt-4">
        <SyncButton size="lg" />
      </div>
    </div>
  );
}
