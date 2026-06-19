import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { corsairAccounts } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { corsair } from "@/server/corsair";
import { eq } from "drizzle-orm";

const createLabelSchema = z.object({
  name: z.string().min(1, "Label name required"),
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

    const result = createLabelSchema.safeParse(body);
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

    const { name, messageListVisibility, labelListVisibility } = result.data;

    // Create label in Gmail via Corsair
    // Supports nested labels with "/" (e.g., "Work/Projects/Milestone-1")
    const tenantClient = corsair.withTenant(user.id);
    const createdLabel = await tenantClient.gmail.api.labels.create({
      userId: "me",
      label: {
        // 1. Name & Structural Hierarchy - supports "/" for nested folders
        name,

        // 2. Sidebar Visibility Controls
        labelListVisibility: labelListVisibility || "labelShow",

        // 3. Thread List View Visibility Controls
        messageListVisibility: messageListVisibility || "show",
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: createdLabel.id,
        name: createdLabel.name,
        type: createdLabel.type,
        color: createdLabel.color,
        messageListVisibility: createdLabel.messageListVisibility,
        labelListVisibility: createdLabel.labelListVisibility,
      },
      error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create label";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}
