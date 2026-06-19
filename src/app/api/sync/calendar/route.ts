import { NextResponse } from "next/server";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { corsair } from "@/server/corsair";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const tenantClient = corsair.withTenant(user.id);

    console.log(`[Calendar Sync] Syncing calendar for user ${user.id}...`);

    // Fetch all calendar events
    const eventsResponse = await tenantClient.googlecalendar.api.events.getMany({
      calendarId: "primary",
    });

    const eventsList = eventsResponse?.items || [];
    console.log(`[Calendar Sync] Fetched ${eventsList.length} calendar events`);

    return NextResponse.json({
      success: true,
      data: {
        calendarEventsCount: eventsList.length,
      },
      message: "Calendar sync completed",
    });
  } catch (error) {
    console.error("[Calendar Sync] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Calendar sync failed",
      },
      { status: 500 }
    );
  }
}
