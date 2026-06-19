import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { preferencesClient } from "@/tanstack/clients";
import type { UpdatePreferencesPayload } from "@/types";

const queryKeys = {
  all: ["preferences"] as const,
};

export const usePreferences = () =>
  useQuery({
    queryKey: queryKeys.all,
    queryFn: async () => await preferencesClient.get(),
    select: (apiData) => apiData.data,
    retry: 1,
  });

export const useUpdatePreferences = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdatePreferencesPayload) =>
      await preferencesClient.update(payload),
    onSuccess: (apiData) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.all });
      return apiData.data;
    },
  });
};
