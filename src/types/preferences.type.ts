export type UserPreferences = {
  id: string;
  userId: string;
  isAutoDraftEnabled: boolean;
  isAutoTriageEnabled: boolean;
  isAutoReplyEnabled: boolean;
  defaultSnoozeHour: string;
  followUpReminderDays: string;
  createdAt: Date;
  updatedAt: Date;
};

export type UpdatePreferencesPayload = {
  isAutoDraftEnabled?: boolean;
  isAutoTriageEnabled?: boolean;
  isAutoReplyEnabled?: boolean;
  defaultSnoozeHour?: string;
  followUpReminderDays?: string;
};
