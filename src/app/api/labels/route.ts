import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { userLabels } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";

const createLabelSchema = z.object({
  name: z.string().min(1, "Label name is required"),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, "Invalid color format"),
});

export async function GET(_request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();

    const labels = await db
      .select()
      .from(userLabels)
      .where(eq(userLabels.userId, user.id));

    return NextResponse.json(
      {
        success: true,
        data: labels,
        error: null,
      },
      { status: 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch labels";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}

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

    const { name, color } = result.data;

    // Create slug from name
    const slug = name
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");

    const label = await db
      .insert(userLabels)
      .values({
        userId: user.id,
        name: name.trim(),
        slug,
        color,
      })
      .returning();

    return NextResponse.json(
      {
        success: true,
        data: label[0],
        error: null,
      },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create label";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}
