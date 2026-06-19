import { create } from "zustand";

/**
 * Universal App Store
 * Contains global state for the Superhuman clone.
 */
interface AppState {
  isComposeOpen: boolean;
  setIsComposeOpen: (open: boolean) => void;
  isAiCommandOpen: boolean;
  setIsAiCommandOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  isComposeOpen: false,
  setIsComposeOpen: (isComposeOpen) => set({ isComposeOpen }),
  isAiCommandOpen: false,
  setIsAiCommandOpen: (isAiCommandOpen) => set({ isAiCommandOpen }),
}));
