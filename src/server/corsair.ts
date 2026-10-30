import { type GmailContext, gmail } from "@corsair-dev/gmail";
import { googlecalendar } from "@corsair-dev/googlecalendar";
import { createCorsair } from "corsair";
import { Pool } from "pg";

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
            const tenantId = ctx.tenantId;

            // Only act if the webhook confirms a new message was received or labels changed
            if (
              response.success &&
              (response.data?.type === "messageReceived" || response.data?.type === "messageLabelChanged") &&
              tenantId
            ) {
              try {
                const tenantClient = corsair.withTenant(tenantId);

                // Retrieve the decrypted access token to call the Gmail API directly
                // to prevent Corsair from automatically caching incomplete stubs in the DB
                const accessToken =
                  await tenantClient.gmail.keys.get_access_token();
                if (!accessToken) return;

                const listRes = await fetch(
                  "https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=3",
                  {
                    headers: { Authorization: `Bearer ${accessToken}` },
                  },
                );
                if (!listRes.ok) return;

                const messageList = await listRes.json();
                const messages = (messageList.messages || []);
                if (messages.length === 0) return;

                // 2. Fetch full details for the absolute newest message
                // (Optimized default path: grab the very top message)
                const primaryMessageId = messages[0].id;
                if (!primaryMessageId) return;

                // Calling api.messages.get automatically fetches the full content
                // and caches it completely in the local database
                const message = await tenantClient.gmail.api.messages.get({
                  userId: "me",
                  id: primaryMessageId,
                });

                if (message.id) {
                  const typedMessage = { ...message, id: message.id };

                  const { processIncomingEmailAI } = await import(
                    "./ai-processor"
                  );
                  await processIncomingEmailAI(
                    tenantId,
                    primaryMessageId,
                    typedMessage,
                  );
                }
              } catch (err) {
                console.error("[Autopilot Engine Failure]:", err);
              }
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