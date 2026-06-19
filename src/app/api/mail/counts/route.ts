import { eq, sql, countDistinct, and } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { corsairEntities, corsairAccounts } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();

    // Get distinct thread counts by category from metadata
    const countsByCategory = await db
      .select({
        category: sql<string>`COALESCE(LOWER((${corsairEntities.metadata}->>'category')), 'inbox')`,
        count: countDistinct(sql`(${corsairEntities.data}->>'threadId')`).as("count"),
      })
      .from(corsairEntities)
      .innerJoin(corsairAccounts, eq(corsairEntities.accountId, corsairAccounts.id))
      .where(
        and(
          eq(corsairAccounts.tenantId, user.id),
          eq(corsairEntities.entityType, "messages")
        )
      )
      .groupBy(sql`COALESCE(LOWER((${corsairEntities.metadata}->>'category')), 'inbox')`);

    const counts = {
      inbox: 0,
      vip: 0,
      newsletter: 0,
      starred: 0,
      archive: 0,
    };

    for (const row of countsByCategory) {
      if (row.category in counts) {
        counts[row.category as keyof typeof counts] = Number(row.count);
      }
    }

    return NextResponse.json({
      success: true,
      data: counts,
      error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch counts";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}
