import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { db } from "@/db";
import { calendarPreferences } from "@/db/schema";
import { eq } from "drizzle-orm";

const updatePreferencesSchema = z.object({
  defaultView: z.enum(["day", "week", "month"]).optional(),
  weekStartDay: z.enum(["sunday", "monday"]).optional(),
  timeZone: z.string().optional(),
  eventReminderMinutes: z.number().optional(),
  enableNotifications: z.boolean().optional(),
  showWeekends: z.boolean().optional(),
  workingHoursStart: z.string().optional(),
  workingHoursEnd: z.string().optional(),
});

export async function GET() {
  try {
    const user = await getAuthenticatedUserOrThrow();

    const prefs = await db
      .select()
      .from(calendarPreferences)
      .where(eq(calendarPreferences.userId, user.id))
      .limit(1);

    if (!prefs.length) {
      // Return default preferences without creating in DB
      return NextResponse.json({
        success: true,
        data: {
          userId: user.id,
          defaultView: "month",
          weekStartDay: "sunday",
          timeZone: "UTC",
          eventReminderMinutes: 15,
          enableNotifications: true,
          showWeekends: true,
          workingHoursStart: "09:00",
          workingHoursEnd: "17:00",
        },
        error: null,
      });
    }

    return NextResponse.json({
      success: true,
      data: prefs[0],
      error: null,
    });
  } catch (error) {
    console.error("Failed to fetch preferences:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch preferences";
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

    const validatedData = updatePreferencesSchema.parse(body);

    // Check if preferences exist
    const existing = await db
      .select()
      .from(calendarPreferences)
      .where(eq(calendarPreferences.userId, user.id))
      .limit(1);

    if (existing.length) {
      // Update existing
      const updated = await db
        .update(calendarPreferences)
        .set({
          defaultView: validatedData.defaultView || existing[0].defaultView,
          weekStartDay: validatedData.weekStartDay || existing[0].weekStartDay,
          timeZone: validatedData.timeZone || existing[0].timeZone,
          eventReminderMinutes:
            validatedData.eventReminderMinutes ?? existing[0].eventReminderMinutes,
          enableNotifications:
            validatedData.enableNotifications ?? existing[0].enableNotifications,
          showWeekends: validatedData.showWeekends ?? existing[0].showWeekends,
          workingHoursStart: validatedData.workingHoursStart || existing[0].workingHoursStart,
          workingHoursEnd: validatedData.workingHoursEnd || existing[0].workingHoursEnd,
          updatedAt: new Date(),
        })
        .where(eq(calendarPreferences.userId, user.id))
        .returning();

      return NextResponse.json({
        success: true,
        data: updated[0],
        error: null,
      });
    } else {
      // Create new with defaults
      const created = await db
        .insert(calendarPreferences)
        .values({
          userId: user.id,
          defaultView: validatedData.defaultView || "month",
          weekStartDay: validatedData.weekStartDay || "sunday",
          timeZone: validatedData.timeZone || "UTC",
          eventReminderMinutes: validatedData.eventReminderMinutes ?? 15,
          enableNotifications: validatedData.enableNotifications ?? true,
          showWeekends: validatedData.showWeekends ?? true,
          workingHoursStart: validatedData.workingHoursStart || "09:00",
          workingHoursEnd: validatedData.workingHoursEnd || "17:00",
        })
        .returning();

      return NextResponse.json({
        success: true,
        data: created[0],
        error: null,
      });
    }
  } catch (error) {
    console.error("Failed to update preferences:", error);
    const message = error instanceof Error ? error.message : "Failed to update preferences";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: error instanceof z.ZodError ? 400 : 500 }
    );
  }
}
