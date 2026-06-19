import type { CorsairEntity } from "@/db/schema";

export type EmailCategory = "inbox" | "vip" | "newsletter" | "archive" | "starred";

export interface CategoryCounts {
  inbox: number;
  vip: number;
  newsletter: number;
  starred: number;
  archive: number;
}

export interface MIMEPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: unknown[];
}

export interface MessageLike {
  id?: string;
  threadId?: string;
  labelIds?: string[];
  snippet?: string;
  historyId?: string;
  internalDate?: string | number | Date | null;
  payload?: {
    headers?: { name?: string; value?: string }[];
    body?: { attachmentId?: string; size?: number; data?: string };
    parts?: unknown[];
  };
  subject?: string;
  from?: string;
  to?: string;
  date?: string;
  body?: string;
}

export interface EmailFields {
  subject: string;
  sender: string;
  to: string;
  date: string;
  snippet: string;
  body: string;
}

export interface GmailMessageData extends MessageLike {
  threadId?: string;
  historyId?: string;
  from?: string;
  to?: string;
  internalDate?: string;
  date?: string;
}

export interface EmailAttachmentInfo {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  data?: string; // base64 encoded file content (only when needed)
}

export interface ThreadMessage {
  id: string;
  sender: string;
  receiver: string;
  subject: string;
  snippet: string;
  body: string;
  date: string;
  attachments?: EmailAttachmentInfo[];
}

export interface Thread {
  threadId: string;
  messageId: string;
  from: string;
  to: string;
  subject: string;
  snippet: string;
  date: string;
  priority?: string | null;
  labelIds?: string[] | null;
}

export interface AutopilotRule {
  id: string;
  trigger: string;
  action: "archive" | "read" | "triage";
}

export interface SendEmailRequest {
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  body: string;
  threadId?: string;
}

export interface SendEmailResponse {
  id: string;
  threadId?: string;
  snippet?: string;
  historyId?: string;
}

export type GmailLabel = CorsairEntity & {
  data: {
    id: string;
    name: string;
    type: "system" | "user";
    color?: {
      textColor?: string;
      backgroundColor?: string;
    };
    messagesUnread?: number;
    threadsUnread?: number;
    messageListVisibility?: "show" | "hide";
    labelListVisibility?: "labelShow" | "labelShowIfUnread" | "labelHide";
    createdAt?: string;
  };
};
