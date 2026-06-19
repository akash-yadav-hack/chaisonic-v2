import { useQuery } from "@tanstack/react-query";
import { sessionClient } from "../clients";

export const sessionKeys = {
  session: ["session"] as const,
};

export const useSession = () =>
  useQuery({
    queryKey: sessionKeys.session,
    queryFn: async () => await sessionClient.getSession(),
    select: (apiData) => apiData.data,
    retry: 1,
  });
