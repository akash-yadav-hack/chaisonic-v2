import { type NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { db } from "@/db";
import { corsairEntities, corsairAccounts } from "@/db/schema";
import { and, eq, desc, sql } from "drizzle-orm";
import type { GoogleCalendarEvent, EventStatus, Transparency, RSVPStatus } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const tenantId = user.id;

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate"); // Expects YYYY-MM-DD
    const endDate = searchParams.get("endDate");     // Expects YYYY-MM-DD
    const search = searchParams.get("search");       // Search query
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = 50;
    const offset = (page - 1) * limit;

    if (!startDate || !endDate) {
      return NextResponse.json(
        { success: false, data: null, error: "startDate and endDate are required" },
        { status: 400 }
      );
    }

    // Build where conditions dynamically
    const whereConditions = [
      eq(corsairAccounts.tenantId, tenantId),
      eq(corsairEntities.entityType, "events"),
      sql`COALESCE(
        (${corsairEntities.data}->'start'->>'dateTime'),
        (${corsairEntities.data}->'start'->>'date')
      ) >= ${`${startDate}T00:00:00Z`}`,
      sql`COALESCE(
        (${corsairEntities.data}->'end'->>'dateTime'),
        (${corsairEntities.data}->'end'->>'date')
      ) <= ${`${endDate}T23:59:59Z`}`,
    ];

    // Add search filter if provided and not empty
    if (search && search.trim().length > 0) {
      const searchPattern = `%${search.toLowerCase()}%`;
      whereConditions.push(
        sql`(
          COALESCE(${corsairEntities.data}->>'summary', '') ILIKE ${searchPattern} OR
          COALESCE(${corsairEntities.data}->>'description', '') ILIKE ${searchPattern} OR
          COALESCE((${corsairEntities.data}->'attendees')::text, '') ILIKE ${searchPattern}
        )`
      );
    }


    // --- PHASE 1: DIRECT CACHE EXTRACTION ---
    // Instead of waiting on an external API, look straight into the synced entity cache.
    // We map fields using PostgreSQL JSONB extraction operators so that it runs instantly.
    const cachedEvents = await db
      .select({
        id: corsairEntities.entityId, // Google's event ID string
        syncedAt: corsairEntities.createdAt,

        // JSONB Document Attributes Extraction Map
        summary: sql<string>`COALESCE(${corsairEntities.data}->>'summary', '(No Title)')`,
        description: sql<string | null>`${corsairEntities.data}->>'description'`,
        location: sql<string | null>`${corsairEntities.data}->>'location'`,
        status: sql<string>`COALESCE(${corsairEntities.data}->>'status', 'confirmed')`,
        transparency: sql<string>`COALESCE(${corsairEntities.data}->>'transparency', 'opaque')`,
        htmlLink: sql<string>`COALESCE(${corsairEntities.data}->>'htmlLink', '')`,

        // Chronological Windows
        startDateTime: sql<string | null>`${corsairEntities.data}->'start'->>'dateTime'`,
        startDateOnly: sql<string | null>`${corsairEntities.data}->'start'->>'date'`,
        endDateTime: sql<string | null>`${corsairEntities.data}->'end'->>'dateTime'`,
        endDateOnly: sql<string | null>`${corsairEntities.data}->'end'->>'date'`,

        // Complex Objects
        organizer: sql<any>`(${corsairEntities.data}->'organizer')`,
        attendees: sql<any>`(${corsairEntities.data}->'attendees')`,
      })
      .from(corsairEntities)
      .innerJoin(corsairAccounts, eq(corsairEntities.accountId, corsairAccounts.id))
      .where(and(...whereConditions))
      // Order chronologically by event start time
      .orderBy(desc(sql`COALESCE(
        (${corsairEntities.data}->'start'->>'dateTime'), 
        (${corsairEntities.data}->'start'->>'date')
      )`))
      .limit(limit + 1)
      .offset(offset);

    const hasNextPage = cachedEvents.length > limit;
    const paginatedEvents = hasNextPage ? cachedEvents.slice(0, limit) : cachedEvents;

    // --- PHASE 2: FORMAT INTO STANDARDIZED CLIENT TYPES ---
    const formattedEvents: GoogleCalendarEvent[] = paginatedEvents.map((e) => {
      const isAllDay = !e.startDateTime;

      return {
        id: e.id,
        summary: e.summary,
        description: e.description || undefined,
        location: e.location || undefined,
        start: {
          dateTime: e.startDateTime || undefined,
          date: e.startDateOnly || undefined,
        },
        end: {
          dateTime: e.endDateTime || undefined,
          date: e.endDateOnly || undefined,
        },
        status: (e.status as EventStatus) || "confirmed",
        transparency: (e.transparency as Transparency) || "opaque",
        organizer: {
          email: e.organizer?.email || "unknown",
          displayName: e.organizer?.displayName || undefined,
        },
        // Handles array map conversion natively from JSON payload cache chunks
        attendees: Array.isArray(e.attendees)
          ? e.attendees.map((inv: any) => ({
            email: inv.email || "",
            displayName: inv.displayName || undefined,
            responseStatus: (inv.responseStatus as RSVPStatus) || "needsAction",
          }))
          : [],
        created: e.syncedAt.toISOString(),
        updated: e.syncedAt.toISOString(),
        htmlLink: e.htmlLink,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        events: formattedEvents,
        pagination: { page, limit, hasNextPage },
      },
      error: null,
    });
  } catch (error) {
    console.error("Calendar events fetch failed:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch cached events";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}