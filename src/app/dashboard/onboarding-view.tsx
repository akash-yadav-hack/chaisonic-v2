"use client";

import { Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { GmailIcon, GCalendar } from "@/components/icons/google-icons";
import { Button } from "@/components/ui/button";

interface OnboardingViewProps {
  isGmailConnected: boolean;
  isCalendarConnected: boolean;
  errorMsg?: string | null;
}

export function OnboardingView({
  isGmailConnected,
  isCalendarConnected,
  errorMsg,
}: OnboardingViewProps) {
  const [loadingPlugin, setLoadingPlugin] = useState<string | null>(null);

  const handleConnect = async (plugin: string) => {
    setLoadingPlugin(plugin);
    try {
      const res = await fetch(`/api/corsair/connect?plugin=${plugin}`);
      if (!res.ok) {
        throw new Error(await res.text());
      }
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No authorization URL returned");
      }
    } catch (error) {
      console.error(error);
      toast.error(
        `Failed to start connection: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      setLoadingPlugin(null);
    }
  };

  const handleDisconnect = async (plugin: string) => {
    setLoadingPlugin(plugin);
    try {
      const res = await fetch("/api/corsair/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plugin }),
      });
      if (!res.ok) {
        throw new Error("Failed to disconnect");
      }
      toast.success(
        `${plugin === "gmail" ? "Gmail" : "Google Calendar"} disconnected`,
      );
      window.location.reload();
    } catch {
      toast.error("Failed to disconnect account");
    } finally {
      setLoadingPlugin(null);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background text-foreground px-4 py-12">
      {/* Soft Premium Background Ambient Glows */}
      <div className="absolute inset-0 bg-gradient-to-tr from-accent/20 via-transparent to-primary/10 pointer-events-none" />

      <div className="relative z-10 w-full max-w-xl">
        <div className="mb-10 text-center flex flex-col items-center space-y-4">
          <Logo width={80} height={60} />
          <div className="space-y-2">
            <h1 className="bg-gradient-to-b from-foreground to-muted-foreground bg-clip-text text-3xl font-semibold tracking-tight text-transparent sm:text-4xl">
              Welcome to Chai Sonic
            </h1>
            <p className="text-muted-foreground max-w-sm mx-auto text-base">
              Connect Gmail and Google Calendar. Command your workflow with AI. Execute complex tasks with one sentence.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-6 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
            <span className="font-semibold">Connection Error:</span> {errorMsg}
          </div>
        )}

        <div className="space-y-4">
          {/* Gmail Card */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 shadow-sm transition-all sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-muted border border-border">
                <GmailIcon className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-medium text-base text-foreground">Google Mail</h3>
                <p className="text-sm text-muted-foreground leading-normal">
                  Read, write, draft, and automatically triage your emails.
                </p>
              </div>
            </div>

            {isGmailConnected ? (
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="lg"
                  disabled
                  variant="secondary"
                  className="sm:w-28"
                >
                  <span className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-success" /> Connected
                  </span>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => handleDisconnect("gmail")}
                  disabled={loadingPlugin !== null}
                >
                  {loadingPlugin === "gmail" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Disconnect"
                  )}
                </Button>
              </div>
            ) : (
              <Button
                size="lg"
                onClick={() => handleConnect("gmail")}
                disabled={loadingPlugin !== null}
                className="sm:w-28 shrink-0"
              >
                {loadingPlugin === "gmail" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Connect"
                )}
              </Button>
            )}
          </div>

          {/* Calendar Card */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 shadow-sm transition-all sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-muted border border-border">
                <GCalendar className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-medium text-base text-foreground">Google Calendar</h3>
                <p className="text-sm text-muted-foreground leading-normal">
                  View availability and schedule meetings with a single command.
                </p>
              </div>
            </div>

            {isCalendarConnected ? (
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="lg"
                  disabled
                  variant="secondary"
                  className="sm:w-28"
                >
                  <span className="flex items-center gap-1.5">
                    <Check className="h-4 w-4" /> Connected
                  </span>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => handleDisconnect("googlecalendar")}
                  disabled={loadingPlugin !== null}
                >
                  {loadingPlugin === "googlecalendar" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Disconnect"
                  )}
                </Button>
              </div>
            ) : (
              <Button
                size="lg"
                onClick={() => handleConnect("googlecalendar")}
                disabled={loadingPlugin !== null}
                className="sm:w-28 shrink-0"
              >
                {loadingPlugin === "googlecalendar" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Connect"
                )}
              </Button>
            )}
          </div>
        </div>

        <p className="mt-10 text-center text-xs text-muted-foreground/60 tracking-normal max-w-xs mx-auto leading-relaxed">
          Powered by Corsair. All access tokens are encrypted using envelope Key
          Encryption Keys.
        </p>
      </div>
    </div>
  );
}