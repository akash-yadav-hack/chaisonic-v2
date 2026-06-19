"use client";

import { useEffect, useRef } from "react";
import { useInitialSync } from "@/tanstack/queries/sync.query";

export function useFirstTimeSync() {
  const syncMutation = useInitialSync();
  const hasRun = useRef(false);

  useEffect(() => {
    // Only run once per session
    if (hasRun.current) return;
    hasRun.current = true;

    const triggerSync = async () => {
      try {
        console.log("[FirstTimeSync] Checking if initial sync needed...");
        await syncMutation.mutateAsync();
      } catch (error) {
        console.warn("[FirstTimeSync] Sync error:", error);
        // Don't block app if sync fails
      }
    };

    // Trigger after a short delay to ensure auth is ready
    const timer = setTimeout(triggerSync, 500);
    return () => clearTimeout(timer);
  }, [syncMutation]);

  return {
    isLoading: syncMutation.isPending,
    error: syncMutation.error,
  };
}
