import { tool } from "ai";
import { z } from "zod";
import {
  listMessagesAction,
  searchMessagesAction,
  getMessageAction,
  createDraftAction,
  sendMessageAction,
  deleteMessageAction,
  trashMessageAction,
  untrashMessageAction,
  modifyMessageAction,
  listThreadsAction,
  getThreadAction,
  modifyThreadAction,
  trashThreadAction,
  untrashThreadAction,
  listLabelsAction,
  getLabelAction,
  createLabelAction,
  updateLabelAction,
  deleteLabelAction,
} from "@/actions/gmail.actions";

export const createGmailTools = (userId: string) => ({
  render_email_preview: tool({
    description:
      "Render an interactive email preview component in the chat to display full email details including sender, subject, body, date, and labels.",
    inputSchema: z.object({
      messageId: z.string().describe("The email message ID to display"),
    }),
    execute: async (args) => {
      const result = await getMessageAction(userId, {
        messageId: args.messageId,
        format: "full",
      });

      if (!result.success) {
        return { success: false, error: result.error };
      }

      const message = result.data;

      // Parse headers from payload
      let from = "Unknown";
      let to = "Unknown";
      let subject = "No Subject";

      if (message?.payload?.headers) {
        const headers = message.payload.headers;
        const fromHeader = headers.find((h: any) => h.name === "From");
        const toHeader = headers.find((h: any) => h.name === "To");
        const subjectHeader = headers.find((h: any) => h.name === "Subject");

        if (fromHeader?.value) from = fromHeader.value;
        if (toHeader?.value) to = toHeader.value;
        if (subjectHeader?.value) subject = subjectHeader.value;
      }

      // Extract body text
      let bodyText = message?.snippet || "";
      if (message?.payload?.parts) {
        const textPart = message.payload.parts.find((p: any) => p.mimeType === "text/plain");
        if (textPart?.body?.data) {
          try {
            bodyText = Buffer.from(textPart.body.data, "base64").toString("utf-8");
          } catch {
            bodyText = message.snippet || "";
          }
        }
      } else if (message?.payload?.body?.data) {
        try {
          bodyText = Buffer.from(message.payload.body.data, "base64").toString("utf-8");
        } catch {
          bodyText = message.snippet || "";
        }
      }

      return {
        success: true,
        data: {
          type: "email_display",
          messageId: args.messageId,
          from,
          to,
          subject,
          snippet: message?.snippet || bodyText.substring(0, 150),
          body: bodyText,
          date: message?.internalDate || new Date().getTime().toString(),
          labelIds: message?.labelIds || [],
          isUnread: message?.labelIds?.includes("UNREAD") || false,
          hasAttachments: (message?.payload?.parts?.length || 0) > 1,
        },
        message: `Here's the email from ${from} with subject "${subject}". Click expand to see the full message.`,
      };
    },
  }),

  search_emails: tool({
    description: "Search for emails in the mailbox using standard Gmail operators like 'from:', 'subject:', etc.",
    inputSchema: z.object({
      query: z.string().describe("Search query (e.g., 'from:john@example.com is:unread')"),
      maxResults: z.number().optional().describe("Maximum results to return (1-500)"),
    }),
    execute: async (args) => {
      const result = await searchMessagesAction(userId, {
        query: args.query,
        maxResults: args.maxResults,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: `Found ${result.data?.messages?.length || 0} emails.` };
    },
  }),

  list_emails: tool({
    description: "List emails from the mailbox with optional filters.",
    inputSchema: z.object({
      labelIds: z.array(z.string()).optional().describe("Filter by label IDs"),
      query: z.string().optional().describe("Gmail search query"),
      maxResults: z.number().optional().describe("Maximum results to return"),
      includeSpamTrash: z.boolean().optional().describe("Include spam and trash folders"),
    }),
    execute: async (args) => {
      const result = await listMessagesAction(userId, {
        labelIds: args.labelIds,
        query: args.query,
        maxResults: args.maxResults,
        includeSpamTrash: args.includeSpamTrash,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: `Retrieved ${result.data?.messages?.length || 0} emails.` };
    },
  }),

  get_email: tool({
    description: "Get full text body, parts, and headers of a specific email message.",
    inputSchema: z.object({
      messageId: z.string().describe("The email message ID"),
      format: z.enum(["minimal", "full", "raw", "metadata"]).optional().describe("Response format layout"),
    }),
    execute: async (args) => {
      const result = await getMessageAction(userId, {
        messageId: args.messageId,
        format: args.format,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: "Email retrieved successfully." };
    },
  }),

  create_draft: tool({
    description: "Create a draft email without sending it.",
    inputSchema: z.object({
      to: z.string().describe("Recipient email address"),
      subject: z.string().describe("Email subject"),
      body: z.string().describe("Email text body"),
      cc: z.string().optional().describe("CC email address"),
      bcc: z.string().optional().describe("BCC email address"),
    }),
    execute: async (args) => {
      // 🚀 FIXED: Added the required 'userId' as the first parameter
      const result = await createDraftAction(userId, {
        to: args.to,
        subject: args.subject,
        body: args.body,
        cc: args.cc,
        bcc: args.bcc,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: `Draft created successfully (ID: ${result.data?.id}).` };
    },
  }),

  send_email: tool({
    description: "Send a fresh email to one or more recipients.",
    inputSchema: z.object({
      to: z.string().describe("Recipient email address"),
      subject: z.string().describe("Email subject"),
      body: z.string().describe("Email content"),
      cc: z.string().optional().describe("CC email address"),
      bcc: z.string().optional().describe("BCC email address"),
      threadId: z.string().optional().describe("Thread ID to reply to directly"),
    }),
    execute: async (args) => {
      // 🚀 FIXED: Added the required 'userId' as the first parameter
      const result = await sendMessageAction(userId, {
        to: args.to,
        subject: args.subject,
        body: args.body,
        cc: args.cc,
        bcc: args.bcc,
        threadId: args.threadId,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: `Email sent successfully (ID: ${result.data?.id}).` };
    },
  }),

  delete_email: tool({
    description: "Permanently delete an email message by ID.",
    inputSchema: z.object({ messageId: z.string().describe("The email message ID to delete") }),
    execute: async (args) => {
      // 🚀 FIXED: Added parameter structure shift mapping
      const result = await deleteMessageAction(userId, { messageId: args.messageId });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: "Email permanently deleted." };
    },
  }),

  trash_email: tool({
    description: "Move a specific message to the trash folder container.",
    inputSchema: z.object({ messageId: z.string().describe("The email message ID") }),
    execute: async (args) => {
      const result = await trashMessageAction(userId, { messageId: args.messageId });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: "Email moved to trash." };
    },
  }),

  untrash_email: tool({
    description: "Restore an email from the trash folder.",
    inputSchema: z.object({ messageId: z.string().describe("The email message ID") }),
    execute: async (args) => {
      const result = await untrashMessageAction(userId, { messageId: args.messageId });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: "Email restored from trash." };
    },
  }),

  add_label_to_email: tool({
    description: "Apply custom or system labels onto a message.",
    inputSchema: z.object({
      messageId: z.string().describe("The email message ID"),
      labelIds: z.array(z.string()).describe("Label IDs to apply"),
    }),
    execute: async (args) => {
      const result = await modifyMessageAction(userId, {
        messageId: args.messageId,
        addLabelIds: args.labelIds,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: `Labels appended successfully.` };
    },
  }),

  remove_label_from_email: tool({
    description: "Remove labels off an email.",
    inputSchema: z.object({
      messageId: z.string().describe("The email message ID"),
      labelIds: z.array(z.string()).describe("Label IDs to drop"),
    }),
    execute: async (args) => {
      const result = await modifyMessageAction(userId, {
        messageId: args.messageId,
        removeLabelIds: args.labelIds,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: "Labels removed successfully." };
    },
  }),

  list_threads: tool({
    description: "List email conversation threads from the mailbox.",
    inputSchema: z.object({
      query: z.string().optional().describe("Search filter string"),
      labelIds: z.array(z.string()).optional().describe("Filter by label IDs"),
      maxResults: z.number().optional().describe("Maximum threads to fetch"),
    }),
    execute: async (args) => {
      const result = await listThreadsAction(userId, {
        query: args.query,
        labelIds: args.labelIds,
        maxResults: args.maxResults,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: `Retrieved ${result.data?.threads?.length || 0} threads.` };
    },
  }),

  get_thread: tool({
    description: "Get all fully stacked messages grouped in an email conversation thread.",
    inputSchema: z.object({ threadId: z.string().describe("The thread ID") }),
    execute: async (args) => {
      const result = await getThreadAction(userId, { threadId: args.threadId });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: `Retrieved thread tree.` };
    },
  }),

  trash_thread: tool({
    description: "Trash an entire conversation thread chain.",
    inputSchema: z.object({ threadId: z.string().describe("The thread ID") }),
    execute: async (args) => {
      const result = await trashThreadAction(userId, { threadId: args.threadId });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: "Thread moved to trash." };
    },
  }),

  untrash_thread: tool({
    description: "Recover an entire conversation thread back to the mailbox.",
    inputSchema: z.object({ threadId: z.string().describe("The thread ID") }),
    execute: async (args) => {
      const result = await untrashThreadAction(userId, { threadId: args.threadId });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: "Thread restored from trash." };
    },
  }),

  add_label_to_thread: tool({
    description: "Apply a label status to all nested messages across an entire thread conversation.",
    inputSchema: z.object({
      threadId: z.string().describe("The thread ID"),
      labelIds: z.array(z.string()).describe("Labels to apply"),
    }),
    execute: async (args) => {
      const result = await modifyThreadAction(userId, {
        threadId: args.threadId,
        addLabelIds: args.labelIds,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: "Labels applied across thread." };
    },
  }),

  remove_label_from_thread: tool({
    description: "Remove explicit label mappings off an entire conversation thread hierarchy.",
    inputSchema: z.object({
      threadId: z.string().describe("The thread ID"),
      labelIds: z.array(z.string()).describe("Labels to disconnect"),
    }),
    execute: async (args) => {
      const result = await modifyThreadAction(userId, {
        threadId: args.threadId,
        removeLabelIds: args.labelIds,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: "Labels stripped from thread." };
    },
  }),

  list_labels: tool({
    description: "List all categories and user labels available inside the mailbox.",
    inputSchema: z.object({}),
    execute: async () => {
      const result = await listLabelsAction(userId);
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: `Retrieved ${result.data?.labels?.length || 0} labels.` };
    },
  }),

  get_label: tool({
    description: "Get details about an explicit custom or system folder label metadata structure.",
    inputSchema: z.object({ labelId: z.string().describe("The label ID") }),
    execute: async (args) => {
      const result = await getLabelAction(userId, { labelId: args.labelId });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: "Label folder details loaded." };
    },
  }),

  create_label: tool({
    description: "Create a new structural user folder label block inside the workspace inbox context.",
    inputSchema: z.object({
      name: z.string().describe("Label title string (e.g., 'Work/Invoices')"),
      labelListVisibility: z.enum(["labelShow", "labelShowIfUnread", "labelHide"]).optional(),
      messageListVisibility: z.enum(["show", "hide"]).optional(),
    }),
    execute: async (args) => {
      const result = await createLabelAction(userId, {
        name: args.name,
        labelListVisibility: args.labelListVisibility,
        messageListVisibility: args.messageListVisibility,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: `Folder label created successfully.` };
    },
  }),

  update_label: tool({
    description: "Modify parameters on an existing workspace inbox folder label.",
    inputSchema: z.object({
      labelId: z.string().describe("Target folder label entity ID"),
      name: z.string().optional().describe("New folder string title path modification"),
      labelListVisibility: z.enum(["labelShow", "labelShowIfUnread", "labelHide"]).optional(),
      messageListVisibility: z.enum(["show", "hide"]).optional(),
    }),
    execute: async (args) => {
      const result = await updateLabelAction(userId, {
        labelId: args.labelId,
        name: args.name,
        labelListVisibility: args.labelListVisibility,
        messageListVisibility: args.messageListVisibility,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: "Folder configurations updated successfully." };
    },
  }),

  delete_label: tool({
    description: "Permanently purge a custom label metadata mapping folder off the workspace directory.",
    inputSchema: z.object({ labelId: z.string().describe("Target label string reference id to remove") }),
    execute: async (args) => {
      const result = await deleteLabelAction(userId, { labelId: args.labelId });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: "Custom folder label purged successfully." };
    },
  }),
});