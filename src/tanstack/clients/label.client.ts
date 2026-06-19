import type { ApiResponse, CreateLabelPayload, Label } from "@/types";
import { apiClient } from "../api";

export const labelClient = {
  list: async () => {
    const response = await apiClient.get<ApiResponse<Label[]>>("/labels");
    return response.data;
  },

  create: async (payload: CreateLabelPayload) => {
    const response = await apiClient.post<ApiResponse<Label>>("/labels", payload);
    return response.data;
  },

  delete: async (labelId: string) => {
    const response = await apiClient.delete<ApiResponse<null>>(`/labels/${labelId}`);
    return response.data;
  },
};
