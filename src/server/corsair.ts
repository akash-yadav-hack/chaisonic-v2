import { type GmailContext, gmail } from "@corsair-dev/gmail";
import { googlecalendar } from "@corsair-dev/googlecalendar";
import { createCorsair } from "corsair";
import { Pool } from "pg";
import { processIncomingEmailAI } from "./ai-processor";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
});

export const corsair = createCorsair({
  plugins: [
    gmail({
      webhookHooks: {
        messageChanged: {
          after: async (ctx: GmailContext, response) => {
            if (!response.success || response.data?.type !== "messageReceived" || !ctx.tenantId) {
              return;
            }
            console.log(response)
            try {
              const res = response.data;
              if (res.type !== "messageReceived") {
                return;
              }

              console.log("[Webhook Info] Received messageReceived event. Fetching latest inbox messages from Google API...");
              const tenantClient = corsair.withTenant(ctx.tenantId);

              // 1. Fetch the latest inbox messages
              const listRes = await tenantClient.gmail.api.messages.list({
                userId: "me",
                q: "in:inbox",
                maxResults: 2,
              });

              const inboxMessages = listRes.messages || [];
              if (!inboxMessages.length) return;

              for (const basicMsg of inboxMessages) {
                const messageId = basicMsg.id;
                if (!messageId) continue;

                // 2. Fetch the message details
                const fullMessage = await tenantClient.gmail.api.messages.get({
                  id: messageId,
                  userId: "me",
                  format: "full",
                });

                const isSent = fullMessage.labelIds?.includes("SENT");
                const isDraft = fullMessage.labelIds?.includes("DRAFT");

                if (!isSent && !isDraft && fullMessage.id) {
                  const cached = await tenantClient.gmail.db.messages.findByEntityId(messageId);
                  const isPlaceholder = !!(cached && cached.data && !cached.data.payload && !cached.data.snippet);
                  const metadata = (cached as any)?.metadata || {};
                  const hasAiProcessed = !!(metadata.category && metadata.aiSummary);

                  // If it's a new email OR currently cached as a placeholder OR has not been processed by AI
                  if (!cached || isPlaceholder || !hasAiProcessed) {
                    console.log(`[Webhook Info] Processing message ${messageId} via AI Autopilot...`);
                    const messageWithId = {
                      ...fullMessage,
                      id: fullMessage.id,
                    };

                    // Upsert details to cache
                    await tenantClient.gmail.db.messages.upsertByEntityId(messageId, messageWithId);

                    // Run AI Autopilot processing
                    await processIncomingEmailAI(ctx.tenantId, messageId, messageWithId);
                  }
                }
              }
            } catch (err) {
              console.error("[Message Processing Error]:", err);
            }
          },
        },
      },
    }),
    googlecalendar(),
  ],
  database: pool,
  kek: process.env.CORSAIR_KEK!,
  multiTenancy: true,
});
