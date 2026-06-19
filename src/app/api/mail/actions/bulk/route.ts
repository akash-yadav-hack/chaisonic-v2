import { and, eq, sql, inArray } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { corsairEntities } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";

const bulkEmailActionSchema = z.object({
  threadIds: z.array(z.string()).min(1, "At least one thread ID required"),
  action: z.enum(["archive", "unarchive", "star", "unstar"]),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const body = await request.json();

    const result = bulkEmailActionSchema.safeParse(body);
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

    const { threadIds, action } = result.data;

    // Determine new category based on action
    let newCategory: "inbox" | "archive" | "starred" = "inbox";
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

    // Update metadata for all entities with these threadIds
    await db
      .update(corsairEntities)
      .set({
        metadata: sql`jsonb_set(${corsairEntities.metadata}, '{category}', ${JSON.stringify(newCategory)})`,
      })
      .where(
        and(
          eq(corsairEntities.entityType, "messages"),
          sql`(${corsairEntities.data}->>'threadId') = ANY(${threadIds}::text[])`,
        ),
      );

    return NextResponse.json(
      {
        success: true,
        data: {
          count: threadIds.length,
        },
        error: null,
      },
      { status: 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to perform bulk action";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}
