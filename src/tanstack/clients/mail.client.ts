import type { ApiResponse, AutopilotRule, Thread, SendEmailRequest, SendEmailResponse, CategoryCounts, GmailLabel } from "@/types";
import { apiClient } from "../api";

export interface EmailAttachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
}

export interface ThreadMessage {
  id: string;
  sender: string;
  receiver: string;
  subject: string;
  snippet: string;
  body: string;
  date: string;
  attachments?: EmailAttachment[];
}

export const mailClient = {
  getThreads: async (labelId = "INBOX", limit = 20, offset = 0) => {
    const params = new URLSearchParams({
      label: labelId,
      limit: String(limit),
      offset: String(offset)
    });
    const response = await apiClient.get<
      ApiResponse<{ count: number; threads: Thread[]; pagination: { limit: number; offset: number } }>
    >(`/mail/threads?${params.toString()}`);
    return response.data;
  },

  getCategoryCounts: async () => {
    const response = await apiClient.get<ApiResponse<CategoryCounts>>("/mail/counts");
    return response.data;
  },

  getLabels: async () => {
    const response = await apiClient.get<ApiResponse<GmailLabel[]>>("/mail/labels");
    return response.data;
  },

  createLabel: async (payload: {
    name: string;
    messageListVisibility?: "show" | "hide";
    labelListVisibility?: "labelShow" | "labelShowIfUnread" | "labelHide";
  }) => {
    const response = await apiClient.post<ApiResponse<GmailLabel>>("/mail/labels/create", payload);
    return response.data;
  },

  updateLabel: async (payload: {
    id: string;
    name?: string;
    messageListVisibility?: "show" | "hide";
    labelListVisibility?: "labelShow" | "labelShowIfUnread" | "labelHide";
  }) => {
    const response = await apiClient.post<ApiResponse<GmailLabel>>("/mail/labels/update", payload);
    return response.data;
  },

  sendEmail: async (payload: SendEmailRequest) => {
    const response = await apiClient.post<
      ApiResponse<SendEmailResponse>
    >("/mail/send", payload);
    return response.data;
  },

  archiveThread: async (threadId: string, isArchived: boolean) => {
    const response = await apiClient.post<
      ApiResponse<{ threadId: string; isArchived: boolean }>
    >("/mail/archive", { threadId, isArchived });
    return response.data;
  },
  getRules: async () => {
    const response =
      await apiClient.get<ApiResponse<AutopilotRule[]>>("/mail/rules");
    return response.data;
  },
  createRule: async (payload: { trigger: string; action: string }) => {
    const response = await apiClient.post<ApiResponse<AutopilotRule>>(
      "/mail/rules",
      payload,
    );
    return response.data;
  },
  deleteRule: async (ruleId: string) => {
    const response = await apiClient.delete<ApiResponse<{ id: string }>>(
      `/mail/rules/${ruleId}`,
    );
    return response.data;
  },

  getMessage: async (messageId: string) => {
    const response = await apiClient.get<ApiResponse<ThreadMessage>>(
      `/mail/threads/${messageId}`
    );
    return response.data;
  },
};
