import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { corsairEntities, corsairAccounts } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { and, eq } from "drizzle-orm";

interface MIMEPart {
  mimeType?: string;
  filename?: string;
  body?: {
    data?: string;
    size?: number;
    attachmentId?: string;
  };
  parts?: MIMEPart[];
  partId?: string;
}

function extractBodyFromPayload(part: MIMEPart | null | undefined): string | undefined {
  if (!part) return undefined;

  let html: string | undefined;
  let text: string | undefined;

  const traverse = (p: MIMEPart | null | undefined): void => {
    if (!p) return;

    if (p.body?.data) {
      try {
        const normalized = p.body.data.replace(/-/g, "+").replace(/_/g, "/");
        const decoded = Buffer.from(normalized, "base64").toString("utf-8");
        const mime = p.mimeType?.toLowerCase() || "";

        if (mime.includes("text/html")) html = decoded;
        else if (mime.includes("text/plain") && !text) text = decoded;
      } catch {
        // ignore errors safely
      }
    }

    p.parts?.forEach((sub) => traverse(sub as MIMEPart));
  };

  traverse(part);
  return html || text;
}

function extractAttachmentsFromPayload(
  part: MIMEPart | null | undefined,
): Array<{ id: string; filename: string; mimeType: string; size: number }> {
  if (!part) return [];

  const attachments: Array<{ id: string; filename: string; mimeType: string; size: number }> = [];

  const traverse = (p: MIMEPart | null | undefined): void => {
    if (!p) return;

    if (p.filename && p.body?.attachmentId) {
      attachments.push({
        id: p.body.attachmentId,
        filename: p.filename,
        mimeType: p.mimeType || "application/octet-stream",
        size: p.body.size || 0,
      });
    }

    p.parts?.forEach((sub) => traverse(sub as MIMEPart));
  };

  traverse(part);
  return attachments;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const { id: messageId } = await params;

    if (!messageId) {
      return NextResponse.json(
        { success: false, error: "Message ID is required" },
        { status: 400 }
      );
    }

    const message = await db
      .select({
        id: corsairEntities.id,
        entityId: corsairEntities.entityId,
        rawData: corsairEntities.data,
        metadata: corsairEntities.metadata,
        createdAt: corsairEntities.createdAt,
      })
      .from(corsairEntities)
      .innerJoin(corsairAccounts, eq(corsairEntities.accountId, corsairAccounts.id))
      .where(
        and(
          eq(corsairAccounts.tenantId, user.id),
          eq(corsairEntities.entityId, messageId),
          eq(corsairEntities.entityType, "messages")
        )
      )
      .limit(1);

    if (!message || message.length === 0) {
      return NextResponse.json(
        { success: false, error: "Message not found" },
        { status: 404 }
      );
    }

    let msgData = message[0];
    let metadata = (msgData.metadata as any) || {};
    const hasAiProcessed = !!(metadata.category && metadata.aiSummary);

    if (!hasAiProcessed) {
      console.log(`[GET Thread Detail] Message ${messageId} is missing AI metadata. Processing on-demand...`);
      const gmailPayload = (msgData.rawData as any) || {};
      const messageWithId = {
        ...gmailPayload,
        id: msgData.entityId,
        threadId: gmailPayload.threadId || msgData.entityId,
        snippet: gmailPayload.snippet || "",
      };

      // Import the processor dynamically to avoid circular dependencies if any
      const { processIncomingEmailAI } = await import("@/server/ai-processor");
      await processIncomingEmailAI(user.id, msgData.entityId, messageWithId);

      // Re-fetch the message to get the updated metadata
      const updatedMessage = await db
        .select({
          id: corsairEntities.id,
          entityId: corsairEntities.entityId,
          rawData: corsairEntities.data,
          metadata: corsairEntities.metadata,
          createdAt: corsairEntities.createdAt,
        })
        .from(corsairEntities)
        .innerJoin(corsairAccounts, eq(corsairEntities.accountId, corsairAccounts.id))
        .where(
          and(
            eq(corsairAccounts.tenantId, user.id),
            eq(corsairEntities.entityId, messageId),
            eq(corsairEntities.entityType, "messages")
          )
        )
        .limit(1);

      if (updatedMessage && updatedMessage.length > 0) {
        msgData = updatedMessage[0];
      }
    }

    const gmailPayload = (msgData.rawData as any) || {};
    const headers = gmailPayload.payload?.headers || [];

    const subject = headers.find((h: any) => h.name?.toLowerCase() === "subject")?.value || "(No Subject)";
    const sender = headers.find((h: any) => h.name?.toLowerCase() === "from")?.value || "(Unknown Sender)";
    const receiver = headers.find((h: any) => h.name?.toLowerCase() === "to")?.value || "(Unknown Receiver)";

    const body = extractBodyFromPayload(gmailPayload.payload) || gmailPayload.snippet || "";
    const attachments = extractAttachmentsFromPayload(gmailPayload.payload);

    return NextResponse.json({
      success: true,
      data: {
        id: msgData.entityId,
        sender,
        receiver,
        subject,
        snippet: gmailPayload.snippet || "",
        body,
        date: gmailPayload.date || msgData.createdAt.toISOString(),
        attachments: attachments.length > 0 ? attachments : undefined,
        metadata: msgData.metadata || {},
        labelIds: gmailPayload.labelIds || [],
      },
      error: null,
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Failed to fetch message";
    return NextResponse.json(
      { success: false, error: errMsg },
      { status: 500 }
    );
  }
}
