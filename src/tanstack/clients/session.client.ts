import type { ApiResponse, SessionData } from "@/types";
import { apiClient } from "../api";

export const sessionClient = {
  getSession: async () => {
    const response = await apiClient.get<ApiResponse<SessionData>>("/session");
    return response.data;
  },
};
