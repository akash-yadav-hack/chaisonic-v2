import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { emailActionsClient } from "@/tanstack/clients";

import { mailKeys } from "./mail.query";

export const useEmailAction = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: emailActionsClient.action,
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: mailKeys.allThreads });

      const action = variables.action;
      const params = new URLSearchParams(window.location.search);
      if (action === "archive") {
        params.set("tab", "ARCHIVE");
        params.set("page", "1");
        params.delete("threadId");
        router.push(`/mail?${params.toString()}`);
      } else if (action === "star") {
        params.set("tab", "IMPORTANT");
        params.set("page", "1");
        params.delete("threadId");
        router.push(`/mail?${params.toString()}`);
      }
    },
  });
};

export const useBulkEmailAction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: emailActionsClient.bulkAction,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mailKeys.allThreads });
    },
  });
};

export const useAddLabelToEmail = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: emailActionsClient.addLabel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mailKeys.allThreads });
    },
  });
};

export const useRemoveLabelFromEmail = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: emailActionsClient.removeLabel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mailKeys.allThreads });
    },
  });
};
