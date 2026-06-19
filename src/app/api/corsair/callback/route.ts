import { processOAuthCallback } from "corsair/oauth";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { gmailAccountMappings } from "@/db/schema";
import { corsair } from "@/server/corsair";



export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const state = searchParams.get("state");

    if (!code || !state) {
      return NextResponse.json(
        { error: "Authorization code and state are required" },
        { status: 400 },
      );
    }

    const origin = new URL(request.url).origin;
    const redirectUri = `${origin}/api/corsair/callback`;

    // 1. Process OAuth callback and save access/refresh tokens securely via Corsair
    const result = await processOAuthCallback(corsair, {
      code,
      state,
      redirectUri,
    });

    console.log(
      `Successfully authorized ${result.plugin} for tenant ${result.tenantId}`,
    );

    // 2. Retrieve the Gmail profile using the temporary token before envelope encryption locks it down
    if (result.plugin === "gmail" && result.tenantId) {
      try {
        const tenant = corsair.withTenant(result.tenantId);
        const accessToken = await tenant.gmail.keys.get_access_token();

        if (accessToken) {
          const profileRes = await fetch(
            "https://gmail.googleapis.com/gmail/v1/users/me/profile",
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
              },
            },
          );

          if (profileRes.ok) {
            const data = await profileRes.json();
            const emailAddress = data.emailAddress;

            if (emailAddress) {
              // Upsert the explicit mapping record
              await db
                .insert(gmailAccountMappings)
                .values({
                  userId: result.tenantId,
                  email: emailAddress.toLowerCase().trim(),
                })
                .onConflictDoUpdate({
                  target: gmailAccountMappings.email,
                  set: {
                    userId: result.tenantId,
                    updatedAt: new Date(),
                  },
                });

              console.log(
                `[OAuth Callback] Mapped Gmail address ${emailAddress} to tenant ${result.tenantId}`,
              );
            }
          } else {
            console.error(
              `[OAuth Callback] Failed to fetch Gmail profile: status ${profileRes.status}`,
            );
          }
        }
      } catch (err) {
        console.error(
          "[OAuth Callback] Failed to store Gmail account mapping:",
          err,
        );
      }
    }

    return NextResponse.redirect(new URL("/dashboard", request.url));
  } catch (error) {
    console.error("Error processing OAuth callback:", error);
    const origin = new URL(request.url).origin;
    const errorUrl = new URL("/dashboard", origin);
    errorUrl.searchParams.set(
      "error",
      error instanceof Error ? error.message : "OAuth verification failed",
    );
    return NextResponse.redirect(errorUrl);
  }
}
