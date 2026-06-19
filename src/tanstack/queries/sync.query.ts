import { useMutation, useQueryClient } from "@tanstack/react-query";
import { syncClient, type MailSyncResponse } from "../clients/sync.client";

export const syncKeys = {
  initial: ["sync", "initial"] as const,
};

export const useInitialSync = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => await syncClient.triggerInitialSync(),
    onSuccess: (data) => {
      console.log("[Sync] Initial sync completed:", {
        mail: data.mail.data?.message,
        calendar: data.calendar.data?.message,
      });

      // Invalidate related queries to refresh UI
      queryClient.invalidateQueries({
        queryKey: ["mail", "threads"],
      });
      queryClient.invalidateQueries({
        queryKey: ["calendar", "events"],
      });
    },
    onError: (error) => {
      console.error("[Sync] Error:", error);
    },
  });
};
