import { NextResponse } from "next/server";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { corsair } from "@/server/corsair";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const tenantClient = corsair.withTenant(user.id);

    console.log(
      `[Mail Sync] Running live API message sync for user: ${user.id}`,
    );

    // 1. Fetch live labels directly from Google and create defaults if needed
    const labelsResponse = await tenantClient.gmail.api.labels.list({
      userId: "me",
    });
    const labelsList = labelsResponse?.labels || [];
    console.log(`[Mail Sync] Live API Labels: ${labelsList.length}`);

    // Create default custom labels if they don't exist (Gmail system labels like INBOX, IMPORTANT, SPAM are skipped to save time)
    const customLabels = ["VIP", "NEWSLETTER", "ARCHIVE"];

    for (const labelName of customLabels) {
      const labelExists = labelsList.some(
        (l) => l.name?.toUpperCase() === labelName.toUpperCase(),
      );

      if (!labelExists) {
        try {
          await tenantClient.gmail.api.labels.create({
            label: {
              name: labelName,
              labelListVisibility: "labelShow",
              messageListVisibility: "show",
            },
          });
          console.log(`[Mail Sync] Created custom label on Gmail: ${labelName}`);
        } catch (labelError) {
          console.warn(
            `[Mail Sync] Failed to create custom label ${labelName}:`,
            labelError,
          );
        }
      } else {
        console.log(`[Mail Sync] Custom label already exists: ${labelName}`);
      }
    }

    // 2. Fetch exactly 10 basic message elements from the inbox
    const messagesResponse = await tenantClient.gmail.api.messages.list({
      userId: "me",
      q: "in:inbox",
      maxResults: 10, // 💡 Capped strictly at 10 items to prevent rate limits
    });

    // Notice the reference matching name array accessor: .messages
    const basicMessages = messagesResponse?.messages || [];
    console.log(
      `[Mail Sync] Found ${basicMessages.length} basic message items. Hydrating data payloads...`,
    );

    // 3. 🚀 Hydrate all 10 messages simultaneously using messages.get
    const hydrationPromises = basicMessages.map(async (basicMsg) => {
      if (!basicMsg.id) return null;
      try {
        // This pulls the whole message (headers, snippet, payload body)
        return await tenantClient.gmail.api.messages.get({
          id: basicMsg.id,
          userId: "me",
          format: "full", // 🌟 Requests the complete, fully hydrated message object
        });
      } catch (err) {
        console.warn(
          `[Mail Sync] Failed to get message payload for ${basicMsg.id}:`,
          err,
        );
        return null;
      }
    });

    // Wait for the 10 parallel items to resolve
    const fullMessagesList = (await Promise.all(hydrationPromises)).filter(
      (msg): msg is NonNullable<typeof msg> => msg !== null,
    );

    console.log(
      `[Mail Sync] Successfully processed ${fullMessagesList.length} whole messages.`,
    );

    return NextResponse.json({
      success: true,
      cached: false,
      data: {
        emailThreadsCount: fullMessagesList.length, // Sharing count match tracking
        labelsCount: labelsList.length,
        messagesCount: fullMessagesList.length,
      },
      message: "Capped live parallel whole message hydration complete.",
    });
  } catch (error) {
    console.error("[Mail Sync] Global Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Mail sync failed",
      },
      { status: 500 },
    );
  }
}
