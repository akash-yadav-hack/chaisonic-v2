import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { mailKeys } from "@/tanstack/queries/mail.query";

export function useThreadsRealtime(userId: string | undefined) {
  const queryClient = useQueryClient();
  const supabaseRef = useRef(createClient());
  const debounceTimerRef = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    if (!userId) return;

    const supabase = supabaseRef.current;
    console.log("[Realtime] Setting up subscription for userId:", userId);

    const channel = supabase
      .channel(`mail-messages-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*", // Listen to INSERT, UPDATE, and DELETE
          schema: "public",
          table: "corsair_entities",
        },
        (payload) => {
          const newData = payload.new as any;
          const entityType = newData?.entity_type;

          // Only process gmail messages
          if (entityType === "messages") {
            // Debounce invalidation to avoid rapid cache updates
            clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = setTimeout(() => {
              console.log("[Realtime] Cache update detected - invalidating threads query");
              queryClient.invalidateQueries({
                queryKey: ["mail", "threads"],
              });
            }, 500);
          }
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log("[Realtime] ✓ Subscribed for userId:", userId);
        }
      });

    return () => {
      clearTimeout(debounceTimerRef.current);
      supabase.removeChannel(channel);
      console.log("[Realtime] ✗ Unsubscribed for userId:", userId);
    };
  }, [userId]);
}
