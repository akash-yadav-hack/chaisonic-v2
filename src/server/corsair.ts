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
            console.log("[Corsair Hook] messageChanged.after hook triggered. Success:", response.success, "TenantId:", ctx.tenantId);
            if (!response.success || !ctx.tenantId) {
              console.log("[Corsair Hook] Exiting hook: success is false or tenantId is missing");
              return;
            }
            const resType = response.data?.type;
            console.log("[Corsair Hook] Response event type:", resType);
            if (resType !== "messageReceived" && resType !== "messageLabelChanged") {
              console.log("[Corsair Hook] Exiting hook: event type is neither messageReceived nor messageLabelChanged");
              return;
            }
            console.log("[Corsair Hook] Raw Response Data:", JSON.stringify(response.data).slice(0, 500));
            try {
              console.log(`[Corsair Hook] Fetching latest inbox messages from Google API for tenant ${ctx.tenantId}...`);
              const tenantClient = corsair.withTenant(ctx.tenantId);

              // 1. Fetch the latest inbox messages
              const listRes = await tenantClient.gmail.api.messages.list({
                userId: "me",
                q: "in:inbox",
                maxResults: 2,
              });

              const inboxMessages = listRes.messages || [];
              console.log(`[Corsair Hook] Found ${inboxMessages.length} inbox messages from Google list API`);
              if (!inboxMessages.length) {
                console.log("[Corsair Hook] No inbox messages found. Exiting hook.");
                return;
              }

              for (const basicMsg of inboxMessages) {
                const messageId = basicMsg.id;
                if (!messageId) {
                  console.log("[Corsair Hook] Skipping message with missing ID");
                  continue;
                }
                console.log(`[Corsair Hook] Fetching full details for message: ${messageId}`);

                // 2. Fetch the message details
                const fullMessage = await tenantClient.gmail.api.messages.get({
                  id: messageId,
                  userId: "me",
                  format: "full",
                });

                const isSent = fullMessage.labelIds?.includes("SENT");
                const isDraft = fullMessage.labelIds?.includes("DRAFT");
                console.log(`[Corsair Hook] Message ${messageId} properties - isSent: ${isSent}, isDraft: ${isDraft}`);

                if (!isSent && !isDraft && fullMessage.id) {
                  console.log(`[Corsair Hook] Querying cached message from local DB for: ${messageId}`);
                  const cached = await tenantClient.gmail.db.messages.findByEntityId(messageId);
                  const isPlaceholder = !!(cached && cached.data && !cached.data.payload && !cached.data.snippet);
                  const metadata = (cached as any)?.metadata || {};
                  const hasAiProcessed = !!(metadata.category && metadata.aiSummary);
                  console.log(`[Corsair Hook] Cache state for ${messageId} - cached: ${!!cached}, isPlaceholder: ${isPlaceholder}, hasAiProcessed: ${hasAiProcessed}`);

                  // If it's a new email OR currently cached as a placeholder OR has not been processed by AI
                  if (!cached || isPlaceholder || !hasAiProcessed) {
                    console.log(`[Corsair Hook] Upserting details to DB cache for message ${messageId}...`);
                    const messageWithId = {
                      ...fullMessage,
                      id: fullMessage.id,
                    };

                    // Upsert details to cache
                    await tenantClient.gmail.db.messages.upsertByEntityId(messageId, messageWithId);
                    console.log(`[Corsair Hook] Successfully cached message ${messageId} in DB.`);

                    // Run AI Autopilot processing
                    console.log(`[Corsair Hook] Starting AI Autopilot processing for message ${messageId}...`);
                    await processIncomingEmailAI(ctx.tenantId, messageId, messageWithId);
                    console.log(`[Corsair Hook] Finished AI Autopilot processing for message ${messageId}.`);
                  } else {
                    console.log(`[Corsair Hook] Message ${messageId} is already fully cached and AI processed. Skipping.`);
                  }
                } else {
                  console.log(`[Corsair Hook] Message ${messageId} is a sent/draft message. Skipping cache/AI processing.`);
                }
              }
            } catch (err) {
              console.error("[Corsair Hook Error]:", err);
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
