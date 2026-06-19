import { create } from "zustand";
import type { User } from "@supabase/supabase-js";

interface UserState {
  user: User | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setIsLoading: (loading: boolean) => void;
  initializeUser: () => Promise<void>;
}

export const useUserStore = create<UserState>((set) => ({
  user: null,
  isLoading: true,

  setUser: (user) => set({ user }),
  setIsLoading: (loading) => set({ isLoading: loading }),

  initializeUser: async () => {
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      set({ user, isLoading: false });
    } catch (error) {
      console.error("Failed to initialize user:", error);
      set({ isLoading: false });
    }
  },
}));
