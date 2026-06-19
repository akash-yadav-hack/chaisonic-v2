import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { gmailAccountMappings } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { corsair } from "@/server/corsair";
import { buildMimeEmail } from "@/lib/mime-builder";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const to = body.to as string;
    const cc = body.cc as string | null;
    const bcc = body.bcc as string | null;
    const subject = body.subject as string;
    const emailBody = body.body as string;

    if (!to || !subject || !emailBody) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: to, subject, body" },
        { status: 400 },
      );
    }

    const user = await getAuthenticatedUserOrThrow();

    const [gmailMapping] = await db
      .select()
      .from(gmailAccountMappings)
      .where(eq(gmailAccountMappings.userId, user.id))
      .limit(1);

    if (!gmailMapping) {
      return NextResponse.json(
        { success: false, error: "Gmail account not connected" },
        { status: 401 },
      );
    }

    // Build MIME email (attachments handled separately if needed)
    const raw = await buildMimeEmail(
      gmailMapping.email,
      to,
      subject,
      emailBody,
      cc || undefined,
      bcc || undefined,
    );

    const tenantClient = corsair.withTenant(user.id);
    const result = await tenantClient.gmail.api.messages.send({
      userId: "me",
      raw,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: result.id,
        threadId: result.threadId,
        snippet: result.snippet,
        historyId: result.historyId,
      },
      error: null,
    });
  } catch (error) {
    const errMsg =
      error instanceof Error ? error.message : "Failed to send email";
    return NextResponse.json(
      { success: false, error: errMsg },
      { status: 500 },
    );
  }
}
