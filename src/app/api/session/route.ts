import { and, eq, isNotNull } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { corsairAccounts, corsairIntegrations } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";



export async function GET(_request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();

    // Query Corsair accounts connections
    const accounts = await db
      .select({
        name: corsairIntegrations.name,
      })
      .from(corsairAccounts)
      .innerJoin(
        corsairIntegrations,
        eq(corsairIntegrations.id, corsairAccounts.integrationId),
      )
      .where(
        and(
          eq(corsairAccounts.tenantId, user.id),
          isNotNull(corsairAccounts.dek),
        ),
      );

    const connectedPlugins = accounts.map((a) => a.name);
    const isGmailConnected = connectedPlugins.includes("gmail");
    const isCalendarConnected = connectedPlugins.includes("googlecalendar");

    return NextResponse.json({
      success: true,
      data: {
        userEmail: user.email || "",
        isGmailConnected,
        isCalendarConnected,
      },
      error: null,
    });
  } catch (error) {
    console.error("API session check failed:", error);
    const message =
      error instanceof Error ? error.message : "Internal Server Error";
    const status = message.includes("Unauthorized") ? 401 : 500;
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: message,
      },
      { status },
    );
  }
}
