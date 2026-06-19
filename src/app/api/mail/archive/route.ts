import { and, eq, sql } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { corsairEntities, corsairAccounts } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";

const archiveSchema = z.object({
  threadId: z.string(),
  isArchived: z.boolean(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const body = await request.json();
    const { threadId, isArchived } = archiveSchema.parse(body);

    const newCategory = isArchived ? "archive" : "inbox";
    const labelIdsToSet = isArchived ? ["ARCHIVE"] : ["INBOX"];

    // Update metadata and labelIds for all entities with this threadId
    await db
      .update(corsairEntities)
      .set({
        metadata: sql`jsonb_set(${corsairEntities.metadata}, '{category}', '"${newCategory}"')`,
        data: sql`jsonb_set(${corsairEntities.data}, '{labelIds}', ${JSON.stringify(labelIdsToSet)}::jsonb)`,
      })
      .where(
        and(
          eq(corsairEntities.entityType, "messages"),
          sql`(${corsairEntities.data}->>'threadId') = ${threadId}`,
        ),
      );

    return NextResponse.json({
      success: true,
      data: { threadId, isArchived },
      error: null,
    });
  } catch (error) {
    console.error("API archive update failed:", error);
    const message =
      error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 },
    );
  }
}
