import type {
  ApiResponse,
  BulkEmailActionPayload,
  EmailActionPayload,
  EmailActionResponse,
  LabelActionPayload,
} from "@/types";
import { apiClient } from "../api";

export const emailActionsClient = {
  action: async (payload: EmailActionPayload) => {
    const response = await apiClient.post<ApiResponse<EmailActionResponse>>(
      "/mail/actions",
      payload
    );
    return response.data;
  },

  bulkAction: async (payload: BulkEmailActionPayload) => {
    const response = await apiClient.post<ApiResponse<{ count: number }>>(
      "/mail/actions/bulk",
      payload
    );
    return response.data;
  },

  addLabel: async (payload: LabelActionPayload) => {
    const response = await apiClient.post<ApiResponse<EmailActionResponse>>(
      "/mail/labels/assign",
      payload
    );
    return response.data;
  },

  removeLabel: async (payload: LabelActionPayload) => {
    const response = await apiClient.post<ApiResponse<EmailActionResponse>>(
      "/mail/labels/remove",
      payload
    );
    return response.data;
  },
};
