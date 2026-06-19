import { useMutation, useQueryClient } from "@tanstack/react-query";
import { emailActionsClient } from "@/tanstack/clients";
import type {
  BulkEmailActionPayload,
  EmailActionPayload,
  LabelActionPayload,
} from "@/types";
import { mailKeys } from "./mail.query";

export const useEmailAction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: emailActionsClient.action,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mailKeys.allThreads });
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
