import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { corsairEntities, corsairAccounts } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { and, eq, sql } from "drizzle-orm";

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

    const initialMessage = await db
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

    if (!initialMessage || initialMessage.length === 0) {
      return NextResponse.json(
        { success: false, error: "Message not found" },
        { status: 404 }
      );
    }

    const initialMsgData = initialMessage[0];
    const initialRaw = (initialMsgData.rawData as any) || {};
    const threadId = initialRaw.threadId || initialMsgData.entityId;

    // Fetch all messages belonging to this threadId ordered chronologically
    let messages = await db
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
          eq(corsairEntities.entityType, "messages"),
          sql`(${corsairEntities.data}->>'threadId') = ${threadId}`
        )
      )
      .orderBy(sql`coalesce((${corsairEntities.data}->>'internalDate')::bigint, 0) ASC`);

    // Verify if the latest message has AI metadata. If not, trigger AI triage on it.
    if (messages.length > 0) {
      const latestMsg = messages[messages.length - 1];
      const latestMetadata = (latestMsg.metadata as any) || {};
      const hasAiProcessed = !!(latestMetadata.category && latestMetadata.aiSummary);

      if (!hasAiProcessed) {
        console.log(`[GET Thread Detail] Latest message ${latestMsg.entityId} in thread ${threadId} is missing AI metadata. Processing...`);
        const latestRaw = (latestMsg.rawData as any) || {};
        const messageWithId = {
          ...latestRaw,
          id: latestMsg.entityId,
          threadId: threadId,
          snippet: latestRaw.snippet || "",
        };

        const { processIncomingEmailAI } = await import("@/server/ai-processor");
        await processIncomingEmailAI(user.id, latestMsg.entityId, messageWithId);

        // Re-fetch thread messages to get updated metadata
        messages = await db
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
              eq(corsairEntities.entityType, "messages"),
              sql`(${corsairEntities.data}->>'threadId') = ${threadId}`
            )
          )
          .orderBy(sql`coalesce((${corsairEntities.data}->>'internalDate')::bigint, 0) ASC`);
      }
    }

    const mappedMessages = messages.map((msg) => {
      const gmailPayload = (msg.rawData as any) || {};
      const headers = gmailPayload.payload?.headers || [];

      const subject = headers.find((h: any) => h.name?.toLowerCase() === "subject")?.value || "(No Subject)";
      const sender = headers.find((h: any) => h.name?.toLowerCase() === "from")?.value || "(Unknown Sender)";
      const receiver = headers.find((h: any) => h.name?.toLowerCase() === "to")?.value || "(Unknown Receiver)";

      const body = extractBodyFromPayload(gmailPayload.payload) || gmailPayload.snippet || "";
      const attachments = extractAttachmentsFromPayload(gmailPayload.payload);

      return {
        id: msg.entityId,
        sender,
        receiver,
        subject,
        snippet: gmailPayload.snippet || "",
        body,
        date: gmailPayload.date || msg.createdAt.toISOString(),
        attachments: attachments.length > 0 ? attachments : undefined,
        metadata: msg.metadata || {},
        labelIds: gmailPayload.labelIds || [],
      };
    });

    // Extract the unified/latest metadata for the thread
    const latestMessage = mappedMessages[mappedMessages.length - 1] || {};
    const latestMessageMetadata = latestMessage.metadata || {};

    return NextResponse.json({
      success: true,
      data: {
        ...latestMessage,
        threadId,
        messages: mappedMessages,
        metadata: latestMessageMetadata,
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
