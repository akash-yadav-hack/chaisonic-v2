"use client";

import { useEffect, useRef } from "react";
import { useInitialSync } from "@/tanstack/queries/sync.query";

export function useFirstTimeSync(enabled = false) {
  const syncMutation = useInitialSync();
  const hasRun = useRef(false);

  useEffect(() => {
    // Only run if user is actually connected and hasn't run yet
    if (!enabled || hasRun.current) return;
    hasRun.current = true;

    const triggerSync = async () => {
      try {
        console.log("[FirstTimeSync] Starting initial sync...");
        await syncMutation.mutateAsync();
      } catch (error) {
        console.warn("[FirstTimeSync] Sync error:", error);
      }
    };

    const timer = setTimeout(triggerSync, 500);
    return () => clearTimeout(timer);
  }, [enabled, syncMutation]);

  return {
    isLoading: syncMutation.isPending,
    error: syncMutation.error,
  };
}
