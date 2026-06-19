import { create } from "zustand";

export interface AutopilotRule {
  id: string;
  trigger: string;
  action: "archive" | "read" | "triage";
}

interface MailState {
  activeTab: "inbox" | "vip" | "newsletter" | "archive" | "starred";
  setActiveTab: (tab: "inbox" | "vip" | "newsletter" | "archive" | "starred") => void;
  archivedThreadIds: string[];
  archiveThread: (id: string) => void;
  unarchiveThread: (id: string) => void;
  snoozedThreads: Record<string, string>; // threadId -> ISO string
  snoozeThread: (id: string, until: string) => void;
  unsnoozeThread: (id: string) => void;
  autopilotRules: AutopilotRule[];
  addAutopilotRule: (
    trigger: string,
    action: "archive" | "read" | "triage",
  ) => void;
  removeAutopilotRule: (id: string) => void;
}

export const useMailStore = create<MailState>((set) => ({
  activeTab: "inbox",
  setActiveTab: (activeTab) => set({ activeTab }),
  archivedThreadIds: [],
  archiveThread: (id) =>
    set((state) => ({
      archivedThreadIds: [...state.archivedThreadIds, id],
    })),
  unarchiveThread: (id) =>
    set((state) => ({
      archivedThreadIds: state.archivedThreadIds.filter((tId) => tId !== id),
    })),
  snoozedThreads: {},
  snoozeThread: (id, until) =>
    set((state) => ({
      snoozedThreads: { ...state.snoozedThreads, [id]: until },
    })),
  unsnoozeThread: (id) =>
    set((state) => {
      const copy = { ...state.snoozedThreads };
      delete copy[id];
      return { snoozedThreads: copy };
    }),
  autopilotRules: [
    {
      id: "rule-1",
      trigger: "Snippet contains 'receipt'",
      action: "archive",
    },
    {
      id: "rule-2",
      trigger: "Category is 'newsletter'",
      action: "read",
    },
  ],
  addAutopilotRule: (trigger, action) =>
    set((state) => ({
      autopilotRules: [
        ...state.autopilotRules,
        {
          id: `rule-${Date.now()}`,
          trigger,
          action,
        },
      ],
    })),
  removeAutopilotRule: (id) =>
    set((state) => ({
      autopilotRules: state.autopilotRules.filter((r) => r.id !== id),
    })),
}));
