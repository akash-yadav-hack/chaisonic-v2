import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { userLabels } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ labelId: string }> }
) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const { labelId } = await params;

    // Verify the label belongs to the user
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

    // Delete the label
    await db.delete(userLabels).where(eq(userLabels.id, labelId));

    return NextResponse.json(
      {
        success: true,
        data: null,
        error: null,
      },
      { status: 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete label";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}
