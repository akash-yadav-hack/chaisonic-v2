import { NextResponse } from "next/server";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { db } from "@/db";
import { corsairAccounts, corsairIntegrations, corsairEntities } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUserOrThrow();

    // Parse pagination and filter parameters
    const { searchParams } = new URL(request.url);
    const label = searchParams.get("label") || "INBOX";
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    console.log(`[Mail Threads] Fetching threads for label: ${label}, limit: ${limit}, offset: ${offset}`);

    // 1. Get the Corsair account ID for the user
    const account = await db
      .select({ id: corsairAccounts.id })
      .from(corsairAccounts)
      .innerJoin(
        corsairIntegrations,
        eq(corsairIntegrations.id, corsairAccounts.integrationId)
      )
      .where(
        and(
          eq(corsairAccounts.tenantId, user.id),
          eq(corsairIntegrations.name, "gmail")
        )
      )
      .limit(1);

    const accountId = account[0]?.id;
    if (!accountId) {
      return NextResponse.json({
        success: true,
        data: { count: 0, threads: [], pagination: { limit, offset, hasMore: false } }
      });
    }

    // 2. Fetch the total thread count matching the label directly from DB
    const countResult = await db
      .select({
        count: sql<number>`count(distinct (${corsairEntities.data}->>'threadId'))`,
      })
      .from(corsairEntities)
      .where(
        and(
          eq(corsairEntities.accountId, accountId),
          eq(corsairEntities.entityType, "messages"),
          sql`${corsairEntities.data}->'labelIds' @> ${JSON.stringify([label])}::jsonb`
        )
      );

    const totalCount = Number(countResult[0]?.count || 0);

    // 3. Query paginated threads directly in SQL using DISTINCT ON
    // We group by threadId and order by internalDate descending (newest first)
    const threadsQuery = await db
      .select({
        threadId: sql<string>`thread_id`,
        id: sql<string>`entity_id`,
        from: sql<string>`email_from`,
        to: sql<string>`email_to`,
        subject: sql<string>`email_subject`,
        snippet: sql<string>`email_snippet`,
        internalDate: sql<string>`internal_date`,
        priority: sql<string | null>`email_priority`,
        labelIds: sql<string[] | null>`label_ids`,
      })
      .from(sql`(
        SELECT DISTINCT ON (${corsairEntities.data}->>'threadId') 
          (${corsairEntities.data}->>'threadId') as thread_id,
          ${corsairEntities.entityId} as entity_id,
          (
            SELECT h->>'value'
            FROM jsonb_array_elements(${corsairEntities.data}->'payload'->'headers') h
            WHERE lower(h->>'name') = 'from'
            LIMIT 1
          ) as email_from,
          (
            SELECT h->>'value'
            FROM jsonb_array_elements(${corsairEntities.data}->'payload'->'headers') h
            WHERE lower(h->>'name') = 'to'
            LIMIT 1
          ) as email_to,
          (
            SELECT h->>'value'
            FROM jsonb_array_elements(${corsairEntities.data}->'payload'->'headers') h
            WHERE lower(h->>'name') = 'subject'
            LIMIT 1
          ) as email_subject,
          (${corsairEntities.data}->>'snippet') as email_snippet,
          (${corsairEntities.data}->>'internalDate') as internal_date,
          (${corsairEntities.metadata}->>'priority') as email_priority,
          (${corsairEntities.data}->'labelIds') as label_ids
        FROM ${corsairEntities}
        WHERE ${corsairEntities.accountId} = ${accountId}
          AND ${corsairEntities.entityType} = 'messages'
          AND (${corsairEntities.data}->>'threadId') IN (
            SELECT DISTINCT (sub_msg.data->>'threadId')
            FROM ${corsairEntities} sub_msg
            WHERE sub_msg.account_id = ${accountId}
              AND sub_msg.entity_type = 'messages'
              AND sub_msg.data->'labelIds' @> ${JSON.stringify([label])}::jsonb
          )
        ORDER BY (${corsairEntities.data}->>'threadId'), 
                 coalesce((${corsairEntities.data}->>'internalDate')::bigint, 0) DESC
      ) as unique_threads`)
      .orderBy(sql`coalesce((internal_date)::bigint, 0) DESC`)
      .limit(limit)
      .offset(offset);

    const threads = threadsQuery.map((t) => ({
      threadId: t.threadId,
      messageId: t.id,
      from: t.from,
      to: t.to,
      subject: t.subject,
      snippet: t.snippet,
      date: t.internalDate,
      priority: t.priority,
      labelIds: t.labelIds,
    }));

    return NextResponse.json({
      success: true,
      data: {
        count: totalCount,
        threads: threads,
        pagination: { limit, offset, hasMore: totalCount > offset + limit }
      }
    });
  } catch (error) {
    console.error("[Mail Threads Error]:", error);
    return NextResponse.json(
      { success: false, data: null, error: error instanceof Error ? error.message : "Failed to fetch threads" },
      { status: 500 }
    );
  }
}
