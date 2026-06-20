import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SendEmailRequest } from "@/types";
import { mailClient } from "../clients";

export const mailKeys = {
  threads: (labelId: string, page?: number) =>
    ["mail", "threads", labelId, page] as const,
  allThreads: ["mail", "threads"] as const,
  message: (messageId: string) => ["mail", "message", messageId] as const,
  counts: ["mail", "counts"] as const,
  labels: ["mail", "labels"] as const,
  rules: ["mail", "rules"] as const,
  send: ["mail", "send"] as const,
};

export const useThreads = (labelId = "INBOX", page = 1, limit = 20) => {
  const offset = (page - 1) * limit;

  const { data: apiData, ...rest } = useQuery({
    queryKey: mailKeys.threads(labelId, page),
    queryFn: async () => await mailClient.getThreads(labelId, limit, offset),
    retry: 1,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const count = apiData?.data?.count ?? 0;
  const hasNextPage = (offset + limit) < count;

  return {
    data: apiData?.data?.threads ?? [],
    count,
    pagination: { page, limit, hasNextPage },
    ...rest,
  };
};

export const useCategoryCounts = () =>
  useQuery({
    queryKey: mailKeys.counts,
    queryFn: async () => await mailClient.getCategoryCounts(),
    retry: 1,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
    select: (apiData) => apiData.data,
  });

export const useLabels = () =>
  useQuery({
    queryKey: mailKeys.labels,
    queryFn: async () => await mailClient.getLabels(),
    retry: 1,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    select: (apiData) => apiData.data,
  });

export const useCreateLabelMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      messageListVisibility?: "show" | "hide";
      labelListVisibility?: "labelShow" | "labelShowIfUnread" | "labelHide";
    }) => await mailClient.createLabel(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mailKeys.labels });
    },
  });
};

export const useUpdateLabelMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      id: string;
      name?: string;
      messageListVisibility?: "show" | "hide";
      labelListVisibility?: "labelShow" | "labelShowIfUnread" | "labelHide";
    }) => await mailClient.updateLabel(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mailKeys.labels });
    },
  });
};

export const useRules = () =>
  useQuery({
    queryKey: mailKeys.rules,
    queryFn: async () => await mailClient.getRules(),
    select: (apiData) => apiData.data,
    retry: 1,
  });

export const useArchiveMutation = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async ({
      threadId,
      isArchived,
    }: {
      threadId: string;
      isArchived: boolean;
    }) => await mailClient.archiveThread(threadId, isArchived),
    onSuccess: (data, variables) => {
      // Invalidate all tab caches since archiving moves a thread across categories
      queryClient.invalidateQueries({ queryKey: mailKeys.allThreads });

      if (variables.isArchived) {
        const params = new URLSearchParams(window.location.search);
        params.set("tab", "ARCHIVE");
        params.set("page", "1");
        params.delete("threadId");
        router.push(`/mail?${params.toString()}`);
      }
    },
  });
};

export const useCreateRuleMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { trigger: string; action: string }) =>
      await mailClient.createRule(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mailKeys.rules });
    },
  });
};

export const useDeleteRuleMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ruleId: string) => await mailClient.deleteRule(ruleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mailKeys.rules });
    },
  });
};

export const useSendEmailMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SendEmailRequest) =>
      await mailClient.sendEmail(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mailKeys.allThreads });
      queryClient.invalidateQueries({ queryKey: ["mail", "message"] });
      queryClient.invalidateQueries({ queryKey: mailKeys.counts });
    },
  });
};

export const useThreadMessage = (messageId: string | null) => {
  return useQuery({
    queryKey: mailKeys.message(messageId || ""),
    queryFn: async () => {
      if (!messageId) return null;
      const response = await mailClient.getMessage(messageId);
      return response?.data || null;
    },
    enabled: !!messageId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};
