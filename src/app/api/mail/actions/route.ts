import { and, eq, sql } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { corsairEntities } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";

const emailActionSchema = z.object({
  threadId: z.string().min(1),
  action: z.enum(["archive", "unarchive", "star", "unstar"]),
});

const bulkEmailActionSchema = z.object({
  threadIds: z.array(z.string()).min(1),
  action: z.enum(["archive", "unarchive", "star", "unstar"]),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const body = await request.json();

    const result = emailActionSchema.safeParse(body);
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

    const { threadId, action } = result.data;

    // Get current metadata
    const thread = await db
      .select({ metadata: corsairEntities.metadata })
      .from(corsairEntities)
      .where(
        and(
          eq(corsairEntities.entityType, "messages"),
          sql`(${corsairEntities.data}->>'threadId') = ${threadId}`,
        ),
      )
      .then((rows) => rows[0]);

    if (!thread) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: "Thread not found",
        },
        { status: 404 }
      );
    }

    const metadata = (thread.metadata as any) || {};

    // Apply action - update category based on action
    let newCategory = metadata.category || "inbox";
    switch (action) {
      case "archive":
        newCategory = "archive";
        break;
      case "unarchive":
        newCategory = "inbox";
        break;
      case "star":
        newCategory = "starred";
        break;
      case "unstar":
        newCategory = "inbox";
        break;
    }

    let labelIdsToSet: string[] = [];
    if (action === "archive") {
      labelIdsToSet = ["ARCHIVE"];
    } else if (action === "star") {
      labelIdsToSet = ["IMPORTANT"];
    } else {
      labelIdsToSet = ["INBOX"];
    }

    await db
      .update(corsairEntities)
      .set({
        metadata: sql`jsonb_set(${corsairEntities.metadata}, '{category}', ${JSON.stringify(newCategory)})`,
        data: sql`jsonb_set(${corsairEntities.data}, '{labelIds}', ${JSON.stringify(labelIdsToSet)}::jsonb)`,
      })
      .where(
        and(
          eq(corsairEntities.entityType, "messages"),
          sql`(${corsairEntities.data}->>'threadId') = ${threadId}`,
        ),
      );

    return NextResponse.json(
      {
        success: true,
        data: {
          threadId,
          category: newCategory,
        },
        error: null,
      },
      { status: 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to perform action";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}
