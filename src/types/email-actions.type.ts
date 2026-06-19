export type EmailActionPayload = {
  threadId: string;
  action: "read" | "unread" | "archive" | "unarchive" | "star" | "unstar";
};

export type LabelActionPayload = {
  threadId: string;
  labelId: string;
  action: "add" | "remove";
};

export type BulkEmailActionPayload = {
  threadIds: string[];
  action: "read" | "unread" | "archive" | "unarchive" | "star" | "unstar";
};

export type EmailActionResponse = {
  threadId: string;
  isRead: boolean;
  isArchived: boolean;
  isStarred: boolean;
};
