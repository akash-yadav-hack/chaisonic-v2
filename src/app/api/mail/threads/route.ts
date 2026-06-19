import { NextResponse } from "next/server";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { corsair } from "@/server/corsair";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const tenantClient = corsair.withTenant(user.id);

    // Parse pagination and filter parameters
    const { searchParams } = new URL(request.url);
    const label = searchParams.get("label") || "INBOX";
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    console.log(`[Mail Threads] Fetching threads for label: ${label}, limit: ${limit}, offset: ${offset}`);

    // 🚀 Query messages from cache with label filter
    const messagesCache = await tenantClient.gmail.db.messages.search({
      limit: limit * 5 + offset, // Fetch enough to ensure we get unique threads
    }).then((msgs) =>
      msgs.filter((msg) => {
        const labelIds = msg.data?.labelIds || [];
        return labelIds.includes(label);
      })
    );

    // 🚀 Group messages by threadId, taking the newest message per thread
    const threadMap = new Map<string, any>();
    const threadOrder: string[] = [];

    // Sort by date descending (newest first)
    const sortedMessages = messagesCache.sort((a: any, b: any) => {
      const dateA = new Date(a.data?.internalDate || a.createdAt).getTime();
      const dateB = new Date(b.data?.internalDate || b.createdAt).getTime();
      return dateB - dateA; // Descending: newer emails first
    });

    for (const msg of sortedMessages) {
      const threadId = msg.data?.threadId
      if (!threadId) continue;

      // Take the first (most recent) message for each thread
      if (!threadMap.has(threadId)) {
        threadMap.set(threadId, {
          threadId: threadId,
          messageId: msg.data?.id || msg.id,
          from: msg.data?.from,
          to: msg.data?.to,
          subject: msg.data?.subject,
          snippet: msg.data?.snippet,
          date: msg.data?.internalDate,
        });
        threadOrder.push(threadId);
      }
    }

    console.log(`[Mail Threads] Found ${threadOrder.length} unique threads`);

    // Apply offset and limit to unique threads
    const paginatedThreadIds = threadOrder.slice(offset, offset + limit);
    const threads = paginatedThreadIds.map(id => threadMap.get(id)).filter(Boolean);

    return NextResponse.json({
      success: true,
      data: {
        count: threads.length,
        threads: threads,
        pagination: { limit, offset, hasMore: threadOrder.length > offset + limit }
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
