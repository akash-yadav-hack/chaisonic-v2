import { type NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { corsair } from "@/server/corsair";

export const revalidate = 300; // Cache for 5 minutes

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();

    // Use Corsair's local database layer to get cached labels
    const tenantClient = corsair.withTenant(user.id);
    const labels = await tenantClient.gmail.db.labels.list({
      limit: 100,
    });

    const response = NextResponse.json({
      success: true,
      data: labels,
      error: null,
    });

    // Cache for 5 minutes
    response.headers.set("Cache-Control", "public, max-age=300, s-maxage=300");
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch labels";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
