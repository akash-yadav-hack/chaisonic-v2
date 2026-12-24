import { and, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { corsairAccounts, corsairIntegrations } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const { plugin } = (await request.json()) as { plugin?: string };

    if (!plugin || (plugin !== "gmail" && plugin !== "googlecalendar")) {
      return NextResponse.json(
        { error: "Valid plugin ('gmail' or 'googlecalendar') is required" },
        { status: 400 },
      );
    }

    const [integration] = await db
      .select({ id: corsairIntegrations.id })
      .from(corsairIntegrations)
      .where(eq(corsairIntegrations.name, plugin))
      .limit(1);

    if (integration) {
      await db
        .delete(corsairAccounts)
        .where(
          and(
            eq(corsairAccounts.tenantId, user.id),
            eq(corsairAccounts.integrationId, integration.id),
          ),
        );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error disconnecting plugin:", error);
    const message =
      error instanceof Error ? error.message : "Internal Server Error";
    const status = message.includes("Unauthorized") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
