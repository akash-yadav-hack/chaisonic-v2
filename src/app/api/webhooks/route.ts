import { processWebhook } from "corsair";
import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { gmailAccountMappings } from "@/db/schema";
import { corsair } from "@/server/corsair";

export async function POST(req: NextRequest) {
  try {
    const url = new URL(req.url);

    // 1. Extract headers safely
    const headers: Record<string, string> = {};
    req.headers.forEach((value, key) => {
      headers[key] = value;
    });

    const contentType = req.headers.get("content-type") || "";
    let body: any;

    if (contentType.includes("application/json")) {
      body = await req.json();
    } else {
      const text = await req.text();
      body = text && text.trim() ? text : {};
    }

    // 2. Resolve tenantId
    let tenantId =
      url.searchParams.get("tenantId") ||
      url.searchParams.get("tenant_id") ||
      undefined;

    // Fallback: Resolve tenantId dynamically via explicit mapping table if payload contains gmail base64 data
    if (!tenantId && body?.message?.data) {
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

          tenantId = mapping[0]?.userId ? String(mapping[0].userId) : undefined;
        }
      } catch (err) {
        console.error(
          "[Webhook Discovery Error] Failed to decode Pub/Sub data:",
          err,
        );
      }
    }

    if (!tenantId) {
      console.warn(
        "[Webhook Warn] Unresolved account mapping context: No tenantId found",
      );
      return NextResponse.json(
        { success: false, error: "Unresolved account mapping context" },
        { status: 400 },
      );
    }

    console.log(`[Webhook Info] Processing webhook for tenantId: ${tenantId}`);

    // 3. Process the webhook via Corsair in the background (non-blocking)
    void (async () => {
      try {
        const result = await processWebhook(corsair, headers, body, {
          tenantId,
        });
        console.info(
          "[Webhook Success] Plugin Processed:",
          result.plugin,
          result.action,
        );
      } catch (err) {
        console.error("[Webhook Background Processing Error]:", err);
      }
    })();

    // Respond 200 immediately to acknowledge receipt and prevent Google Pub/Sub retry storms
    return NextResponse.json({
      success: true,
      message: "Webhook accepted for processing",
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

export async function GET() {
  return NextResponse.json({
    status: "ok",
    message: "Webhook endpoint is active",
    timestamp: new Date().toISOString(),
  });
}
