import { processWebhook } from "corsair";
import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { gmailAccountMappings } from "@/db/schema";
import { corsair } from "@/server/corsair";

export async function POST(req: NextRequest) {
  try {
    console.log("[Webhook Info] Received POST request to webhooks endpoint");
    const url = new URL(req.url);

    // 1. Extract headers safely
    const headers: Record<string, string> = {};
    req.headers.forEach((value, key) => {
      headers[key] = value;
    });
    console.log("[Webhook Info] Received Webhook Headers:", JSON.stringify(headers));

    const contentType = req.headers.get("content-type") || "";
    let body: any;

    if (contentType.includes("application/json")) {
      body = await req.json();
    } else {
      const text = await req.text();
      body = text && text.trim() ? text : {};
    }
    console.log("[Webhook Info] Received Webhook Body snippet:", typeof body === "object" ? JSON.stringify(body).slice(0, 500) : String(body).slice(0, 500));

    // 2. Resolve tenantId
    let tenantId =
      url.searchParams.get("tenantId") ||
      url.searchParams.get("tenant_id") ||
      undefined;
    console.log("[Webhook Info] Initial search param tenantId:", tenantId);

    // Fallback: Resolve tenantId dynamically via explicit mapping table if payload contains gmail base64 data
    if (!tenantId && body?.message?.data) {
      try {
        console.log("[Webhook Info] Resolving tenantId dynamically from Pub/Sub base64 payload");
        const rawData = Buffer.from(body.message.data, "base64").toString(
          "utf-8",
        );
        const decoded = JSON.parse(rawData);
        const emailAddress = decoded.emailAddress;
        console.log("[Webhook Info] Decoded Pub/Sub emailAddress:", emailAddress);

        if (emailAddress) {
          console.log("[Webhook Info] Querying DB mappings for email address:", emailAddress);
          const mapping = await db
            .select({ userId: gmailAccountMappings.userId })
            .from(gmailAccountMappings)
            .where(
              eq(gmailAccountMappings.email, emailAddress.toLowerCase().trim()),
            )
            .limit(1);

          tenantId = mapping[0]?.userId ? String(mapping[0].userId) : undefined;
          console.log("[Webhook Info] Successfully resolved tenantId from DB mapping:", tenantId);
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
        "[Webhook Warn] Unresolved account mapping context: No tenantId found. Exiting request.",
      );
      return NextResponse.json(
        { success: false, error: "Unresolved account mapping context" },
        { status: 400 },
      );
    }

    console.log(`[Webhook Info] Invoking processWebhook with tenantId: ${tenantId}`);

    try {
      const result = await processWebhook(corsair, headers, body, {
        tenantId,
      });
      console.info(
        "[Webhook Success] processWebhook completed successfully. Plugin:",
        result.plugin,
        "Action:",
        result.action,
      );
    } catch (err) {
      console.error("[Webhook Processing Error]:", err);
    }

    return NextResponse.json({
      success: true,
      message: "Webhook processed successfully",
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
