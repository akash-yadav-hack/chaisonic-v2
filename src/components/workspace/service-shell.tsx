"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { OnboardingView } from "@/app/dashboard/onboarding-view";
import { AppSidebar } from "@/components/app-sidebar";
import { ChatAssistant } from "@/components/chat-assistant/chat-assistant";
import { useFirstTimeSync } from "@/hooks/useFirstTimeSync";
import { useSession } from "@/tanstack/queries/session.query";
import { ComposeModal } from "./compose-modal";

interface ServiceShellProps {
  children: React.ReactNode;
}

export function ServiceShell({ children }: ServiceShellProps) {
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Fetch session connection configuration via TanStack Query
  const { data: session, isLoading } = useSession();

  // Trigger first-time sync only if both accounts are already connected
  useFirstTimeSync(Boolean(session?.isGmailConnected && session?.isCalendarConnected));

  if (isLoading) {
    return (
      <div className="flex min-h-screen w-screen flex-col items-center justify-center bg-background text-foreground">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="text-sm text-muted-foreground mt-4 font-medium">
          Loading Chaisonic Workspaces...
        </span>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  // Render connections onboarding view if keys are missing
  if (!session.isGmailConnected || !session.isCalendarConnected) {
    return (
      <OnboardingView
        isGmailConnected={session.isGmailConnected}
        isCalendarConnected={session.isCalendarConnected}
        errorMsg={null}
      />
    );
  }

  return (
    <div className="flex h-screen w-full">
      <AppSidebar onToggleChat={() => setIsChatOpen(!isChatOpen)} />
      <div className="flex-1 flex flex-col overflow-hidden pt-4">
        <div className="flex flex-1 overflow-hidden  rounded-tl-2xl border">
          <div className="flex-1 flex flex-col overflow-hidden">
            {children}
          </div>
          {/* AI Chat Assistant Sidebar - Collapsible */}
          {/* TODO: Add toggle button in ThreadStream/MailView header to open chat */}
          {/* Usage: onClick={() => setIsChatOpen(true)} */}
          <ChatAssistant
            projectId="mail"
            isOpen={isChatOpen}
            setIsOpen={setIsChatOpen}
          // context prop can be populated with selected thread/email data
          />
        </div>
      </div>

      {/* Compose Modal */}
      <ComposeModal />
    </div>
  );
}
