import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { userPreferences } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";

const updatePreferencesSchema = z.object({
  isAutoDraftEnabled: z.boolean().optional(),
  isAutoTriageEnabled: z.boolean().optional(),
  isAutoReplyEnabled: z.boolean().optional(),
  defaultSnoozeHour: z.string().regex(/^\d{2}:\d{2}$/, "Invalid time format (HH:MM)").optional(),
  followUpReminderDays: z.string().regex(/^\d+$/, "Must be a number").optional(),
});

export async function GET(_request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();

    const prefs = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, user.id))
      .then((rows) => rows[0]);

    if (!prefs) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: "Preferences not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: prefs,
        error: null,
      },
      { status: 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch preferences";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const body = await request.json();

    const result = updatePreferencesSchema.safeParse(body);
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

    const updatedPrefs = await db
      .update(userPreferences)
      .set(result.data)
      .where(eq(userPreferences.userId, user.id))
      .returning();

    return NextResponse.json(
      {
        success: true,
        data: updatedPrefs[0],
        error: null,
      },
      { status: 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update preferences";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}
