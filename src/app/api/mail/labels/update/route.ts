import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { corsairAccounts } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { corsair } from "@/server/corsair";
import { eq } from "drizzle-orm";

const updateLabelSchema = z.object({
  id: z.string().min(1, "Label ID required"),
  name: z.string().min(1, "Label name required").optional(),
  messageListVisibility: z.enum(["show", "hide"]).optional(),
  labelListVisibility: z.enum(["labelShow", "labelShowIfUnread", "labelHide"]).optional(),
  color: z.object({
    textColor: z.string().optional(),
    backgroundColor: z.string().optional(),
  }).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const body = await request.json();

    const result = updateLabelSchema.safeParse(body);
    if (!result.success) {
      const firstError = Object.values(result.error.flatten().fieldErrors)[0]?.[0];
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: firstError || "Validation failed",
        },
        { status: 400 }
      );
    }

    // Get user's Gmail account
    const account = await db
      .select()
      .from(corsairAccounts)
      .where(eq(corsairAccounts.tenantId, user.id))
      .then((rows) => rows[0]);

    if (!account) {
      return NextResponse.json(
        { success: false, data: null, error: "Gmail account not connected" },
        { status: 401 }
      );
    }

    const { id, name, messageListVisibility, labelListVisibility } = result.data;

    // System labels (uppercase) cannot be modified in Gmail
    const SYSTEM_LABELS = ["INBOX", "SENT", "DRAFT", "SPAM", "TRASH", "UNREAD", "STARRED", "IMPORTANT", "CHAT", "SCHEDULED", "SNOOZE"];
    if (SYSTEM_LABELS.includes(id)) {
      return NextResponse.json(
        { success: false, data: null, error: "System labels cannot be edited" },
        { status: 400 }
      );
    }

    // Build update object with only provided fields
    const updatePayload: any = {};

    if (name) {
      updatePayload.name = name;
    }
    if (labelListVisibility) {
      updatePayload.labelListVisibility = labelListVisibility;
    }
    if (messageListVisibility) {
      updatePayload.messageListVisibility = messageListVisibility;
    }

    // Update label in Gmail via Corsair
    const tenantClient = corsair.withTenant(user.id);
    const updatedLabel = await tenantClient.gmail.api.labels.update({
      userId: "me",
      id,
      label: updatePayload,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: updatedLabel.id,
        name: updatedLabel.name,
        type: updatedLabel.type,
        color: updatedLabel.color,
        messageListVisibility: updatedLabel.messageListVisibility,
        labelListVisibility: updatedLabel.labelListVisibility,
      },
      error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update label";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}
