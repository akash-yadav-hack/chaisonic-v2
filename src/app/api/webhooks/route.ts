import { processWebhook } from "corsair";
import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { gmailAccountMappings } from "@/db/schema";
import { corsair } from "@/server/corsair";



export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    let tenantId = req.nextUrl.searchParams.get("tenantId");

    // 1. Resolve tenantId dynamically via explicit mapping table
    if (!tenantId && body.message?.data) {
      try {
        const rawData = Buffer.from(body.message.data, "base64").toString(
          "utf-8",
        );
        const decoded = JSON.parse(rawData);
        const emailAddress = decoded.emailAddress;

        if (emailAddress) {
          const mapping = await db
            .select({ userId: gmailAccountMappings.userId })
            .from(gmailAccountMappings)
            .where(
              eq(gmailAccountMappings.email, emailAddress.toLowerCase().trim()),
            )
            .limit(1);

          tenantId = mapping[0]?.userId ? String(mapping[0].userId) : null;
        }
      } catch (err) {
        console.error(
          "[Webhook Discovery Error] Failed to decode Pub/Sub data:",
          err,
        );
      }
    }

    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: "Unresolved account mapping context" },
        { status: 400 },
      );
    }

    // 2. Extract headers safely
    const headers: Record<string, string> = {};
    req.headers.forEach((value, key) => {
      headers[key] = value;
    });

    // 3. Process the webhook via Corsair.
    // Awaiting here keeps the runtime engine alive just long enough to transition
    // into Corsair's plugins before releasing the HTTP context.
    const result = await processWebhook(corsair, headers, body, { tenantId });

    console.log(
      `[Webhook Complete] Processed with result plugin: ${result.plugin}, action: ${result.action}`,
    );

    // Return Corsair's native response wrapped in a Next.js NextResponse so Google gets the exact handshake it expects
    return NextResponse.json(result.response || { success: true }, {
      status: result.response?.statusCode || 200,
      headers: result.responseHeaders,
    });
  } catch (error) {
    console.error("Next.js Webhook Router Error:", error);
    const message =
      error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 },
    );
  }
}