"use server";

import { corsair } from "@/server/corsair";

// Fast inline tenant selector helper
const getClient = (userId: string) => corsair.withTenant(userId);

// Messages
export async function listMessagesAction(
  userId: string,
  input: { query?: string; maxResults?: number; labelIds?: string[]; includeSpamTrash?: boolean }
) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.messages.list({
      userId: "me", // 🚀 Fixed context selector
      q: input.query,
      maxResults: input.maxResults || 10,
      labelIds: input.labelIds,
      includeSpamTrash: input.includeSpamTrash,
    });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to list messages" };
  }
}

export async function searchMessagesAction(userId: string, input: { query: string; maxResults?: number }) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.messages.list({
      userId: "me",
      q: input.query,
      maxResults: input.maxResults || 20,
    });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Search failed" };
  }
}

export async function getMessageAction(
  userId: string,
  input: { messageId: string; format?: "minimal" | "full" | "raw" | "metadata" }
) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.messages.get({
      userId: "me",
      id: input.messageId,
      format: input.format || "full",
    });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to get message" };
  }
}

// Drafts
export async function createDraftAction(
  userId: string,
  input: { to: string; subject: string; body: string; cc?: string; bcc?: string }
) {
  try {
    const client = getClient(userId);
    const mimeMessage = buildMimeMessage({
      from: userId,
      to: input.to,
      cc: input.cc,
      bcc: input.bcc,
      subject: input.subject,
      body: input.body,
    });

    const base64Message = Buffer.from(mimeMessage)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=/g, "");

    const result = await client.gmail.api.drafts.create({
      userId: "me",
      draft: { message: { raw: base64Message } },
    });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to create draft" };
  }
}

export async function sendMessageAction(
  userId: string,
  input: { to: string; subject: string; body: string; cc?: string; bcc?: string; threadId?: string }
) {
  try {
    const client = getClient(userId);
    const mimeMessage = buildMimeMessage({
      from: userId,
      to: input.to,
      cc: input.cc,
      bcc: input.bcc,
      subject: input.subject,
      body: input.body,
    });

    const base64Message = Buffer.from(mimeMessage)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=/g, "");

    const result = await client.gmail.api.messages.send({
      userId: "me",
      raw: base64Message,
      threadId: input.threadId,
    });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to send message" };
  }
}

// Message operations
export async function deleteMessageAction(userId: string, input: { messageId: string }) {
  try {
    const client = getClient(userId);
    await client.gmail.api.messages.delete({ userId: "me", id: input.messageId });
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to delete message" };
  }
}

export async function trashMessageAction(userId: string, input: { messageId: string }) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.messages.trash({ userId: "me", id: input.messageId });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to trash message" };
  }
}

export async function untrashMessageAction(userId: string, input: { messageId: string }) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.messages.untrash({ userId: "me", id: input.messageId });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to untrash message" };
  }
}

export async function modifyMessageAction(
  userId: string,
  input: { messageId: string; addLabelIds?: string[]; removeLabelIds?: string[] }
) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.messages.modify({
      userId: "me",
      id: input.messageId,
      addLabelIds: input.addLabelIds,
      removeLabelIds: input.removeLabelIds,
    });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to modify message" };
  }
}

// Threads
export async function listThreadsAction(
  userId: string,
  input: { query?: string; maxResults?: number; labelIds?: string[]; includeSpamTrash?: boolean }
) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.threads.list({
      userId: "me",
      q: input.query,
      maxResults: input.maxResults || 10,
      labelIds: input.labelIds,
      includeSpamTrash: input.includeSpamTrash,
    });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to list threads" };
  }
}

export async function getThreadAction(
  userId: string,
  input: { threadId: string; format?: "minimal" | "full" | "metadata" }
) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.threads.get({
      userId: "me",
      id: input.threadId,
      format: input.format || "full",
    });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to get thread" };
  }
}

export async function modifyThreadAction(
  userId: string,
  input: { threadId: string; addLabelIds?: string[]; removeLabelIds?: string[] }
) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.threads.modify({
      userId: "me",
      id: input.threadId,
      addLabelIds: input.addLabelIds,
      removeLabelIds: input.removeLabelIds,
    });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to modify thread" };
  }
}

export async function trashThreadAction(userId: string, input: { threadId: string }) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.threads.trash({ userId: "me", id: input.threadId });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to trash thread" };
  }
}

export async function untrashThreadAction(userId: string, input: { threadId: string }) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.threads.untrash({ userId: "me", id: input.threadId });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to untrash thread" };
  }
}

// Labels
export async function listLabelsAction(userId: string) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.labels.list({ userId: "me" });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to list labels" };
  }
}

export async function getLabelAction(userId: string, input: { labelId: string }) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.labels.get({ userId: "me", id: input.labelId });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to get label" };
  }
}

export async function createLabelAction(
  userId: string,
  input: {
    name: string;
    labelListVisibility?: "labelShow" | "labelShowIfUnread" | "labelHide";
    messageListVisibility?: "show" | "hide";
  }
) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.labels.create({
      userId: "me",
      label: {
        name: input.name,
        labelListVisibility: input.labelListVisibility,
        messageListVisibility: input.messageListVisibility,
      },
    });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to create label" };
  }
}

export async function updateLabelAction(
  userId: string,
  input: {
    labelId: string;
    name?: string;
    labelListVisibility?: "labelShow" | "labelShowIfUnread" | "labelHide";
    messageListVisibility?: "show" | "hide";
  }
) {
  try {
    const client = getClient(userId);
    const result = await client.gmail.api.labels.update({
      userId: "me",
      id: input.labelId,
      label: {
        name: input.name,
        labelListVisibility: input.labelListVisibility,
        messageListVisibility: input.messageListVisibility,
      },
    });
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to update label" };
  }
}

export async function deleteLabelAction(userId: string, input: { labelId: string }) {
  try {
    const client = getClient(userId);
    await client.gmail.api.labels.delete({ userId: "me", id: input.labelId });
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to delete label" };
  }
}

function buildMimeMessage(input: {
  from: string;
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  body: string;
}): string {
  let headers = `From: ${input.from}\r\nTo: ${input.to}\r\n`;
  if (input.cc) headers += `Cc: ${input.cc}\r\n`;
  if (input.bcc) headers += `Bcc: ${input.bcc}\r\n`;
  headers += `Subject: ${input.subject}\r\n`;
  headers += `Content-Type: text/plain; charset="UTF-8"\r\n`;
  headers += `MIME-Version: 1.0\r\n\r\n`;
  return headers + input.body;
}