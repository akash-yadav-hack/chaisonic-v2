import type { ApiResponse } from "@/types";
import { apiClient } from "../api";

export interface MailSyncResponse {
  success: boolean;
  cached: boolean;
  data?: {
    emailThreadsCount: number;
    labelsCount: number;
    messagesCount: number;
  };
  message: string;
}

export interface CalendarSyncResponse {
  success: boolean;
  data?: {
    calendarEventsCount: number;
  };
  message: string;
}

export const syncClient = {
  syncMail: async () => {
    const response = await apiClient.post<ApiResponse<MailSyncResponse>>(
      "/sync/gmail"
    );
    return response.data;
  },

  syncCalendar: async () => {
    const response = await apiClient.post<ApiResponse<CalendarSyncResponse>>(
      "/sync/calendar"
    );
    return response.data;
  },

  triggerInitialSync: async () => {
    const [mailRes, calendarRes] = await Promise.all([
      apiClient.post<ApiResponse<MailSyncResponse>>("/sync/gmail"),
      apiClient.post<ApiResponse<CalendarSyncResponse>>("/sync/calendar"),
    ]);

    return {
      mail: mailRes.data,
      calendar: calendarRes.data,
    };
  },
};
