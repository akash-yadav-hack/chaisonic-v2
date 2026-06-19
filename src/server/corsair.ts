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

            try {
              const tenantClient = corsair.withTenant(ctx.tenantId);
              const messages = await tenantClient.gmail.db.messages.list({ limit: 1 });

              if (!messages.length) return;

              const message = messages[0];
              const isSent = message.data?.labelIds?.includes("SENT");
              const isDraft = message.data?.labelIds?.includes("DRAFT");

              if (!isSent && !isDraft) {
                await processIncomingEmailAI(ctx.tenantId, message.entity_id, message.data);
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
