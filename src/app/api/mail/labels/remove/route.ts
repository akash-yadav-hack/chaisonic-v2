import { and, eq, sql } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { corsairEntities, threadLabelAssignments, userLabels } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";

const labelRemoveSchema = z.object({
  threadId: z.string().min(1),
  labelId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const body = await request.json();

    const result = labelRemoveSchema.safeParse(body);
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

    const { threadId, labelId } = result.data;

    // Verify label exists and belongs to user
    const label = await db
      .select()
      .from(userLabels)
      .where(eq(userLabels.id, labelId))
      .then((rows) => rows[0]);

    if (!label || label.userId !== user.id) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: "Label not found or unauthorized",
        },
        { status: 404 }
      );
    }

    // Verify thread exists
    const thread = await db
      .select()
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

    // Remove label assignment
    await db
      .delete(threadLabelAssignments)
      .where(
        and(
          eq(threadLabelAssignments.threadId, threadId),
          eq(threadLabelAssignments.labelId, labelId)
        )
      );

    return NextResponse.json(
      {
        success: true,
        data: {
          threadId,
        },
        error: null,
      },
      { status: 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to remove label";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}
