import type { ApiResponse, UpdatePreferencesPayload, UserPreferences } from "@/types";
import { apiClient } from "../api";

export const preferencesClient = {
  get: async () => {
    const response = await apiClient.get<ApiResponse<UserPreferences>>("/preferences");
    return response.data;
  },

  update: async (payload: UpdatePreferencesPayload) => {
    const response = await apiClient.put<ApiResponse<UserPreferences>>(
      "/preferences",
      payload
    );
    return response.data;
  },
};
