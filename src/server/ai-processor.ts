import { createOpenAI } from "@ai-sdk/openai";
import { generateObject } from "ai";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { corsairEntities } from "@/db/schema";

const openrouter = createOpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

interface UserCategory {
  id: string;
  name: string;
  color?: string;
}

type PriorityLevel = "HIGH" | "MEDIUM" | "LOW";

export async function processIncomingEmailAI(
  tenantId: string,
  messageId: string,
  message: {
    id: string;
    threadId?: string;
    snippet?: string;
    payload?: {
      headers?: { name?: string; value?: string }[];
    };
  },
) {
  try {
    // 1. Extract message details safely
    const threadId = message.threadId || message.id || messageId;
    const snippet = message.snippet || "";

    let subject = "No Subject";
    let sender = "Unknown Sender";
    const headers = message.payload?.headers;
    if (headers && Array.isArray(headers)) {
      const subj = headers.find((h) => h.name?.toLowerCase() === "subject");
      if (subj?.value) subject = subj.value;
      const from = headers.find((h) => h.name?.toLowerCase() === "from");
      if (from?.value) sender = from.value;
    }

    console.log(
      `[AI Processor] Processing message: threadId=${threadId}, subject=${subject}`,
    );

    // 2. Build prompt with system categories
    const systemCategories = ["inbox", "vip", "newsletter", "archive"];

    const prompt = `
      Analyze this incoming email and help the user respond efficiently:
      From: ${sender}
      Subject: ${subject}
      Content: ${snippet}

      Perform tasks:
      1. Determine Priority from: HIGH, MEDIUM, LOW
         - HIGH: Urgent, action-required, from important contacts
         - MEDIUM: Regular business or personal emails
         - LOW: Marketing, promotional, or subscription content
      2. Classify into Category: ${systemCategories.join(", ")}
         - inbox: Regular business or personal emails
         - vip: From important contacts or marked as VIP
         - newsletter: Marketing, promotional, or subscription content
         - archive: Already processed or archived emails
      3. Create a clear summary (1-2 sentences max)
      4. Generate 3 quick reply options (professional, casual, action-oriented)
    `;

    const { object: aiData } = await generateObject({
      model: openrouter("google/gemini-2.5-flash"),
      schema: z.object({
        priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
        category: z.enum(["inbox", "vip", "newsletter", "archive"]),
        summary: z.string().describe("Clear summary of email's main purpose"),
        smartReplies: z
          .array(z.string())
          .length(3)
          .describe("Three different quick reply suggestions"),
      }),
      prompt: prompt,
    });

    const resolvedCategory = aiData.category;
    const resolvedPriority = aiData.priority;

    // 3. Update metadata in corsairEntities for all records with this threadId
    const aiDraft = `${aiData.smartReplies[0]}\n\n---\n\nBest regards`;

    await db
      .update(corsairEntities)
      .set({
        metadata: sql`jsonb_set(
          jsonb_set(
            jsonb_set(
              jsonb_set(
                jsonb_set(
                  ${corsairEntities.metadata},
                  '{category}',
                  ${JSON.stringify(resolvedCategory)}
                ),
                '{priority}',
                ${JSON.stringify(resolvedPriority)}
              ),
              '{aiSummary}',
              ${JSON.stringify(aiData.summary)}
            ),
            '{aiDraft}',
            ${JSON.stringify(aiDraft)}
          ),
          '{suggestedReplies}',
          ${JSON.stringify(aiData.smartReplies)}
        )`,
      })
      .where(
        and(
          eq(corsairEntities.entityType, "messages"),
          sql`(${corsairEntities.data}->>'threadId') = ${threadId}`,
        ),
      );

    console.log(
      `[AI Autopilot Success] Processed mail ${messageId}: Priority assigned -> ${aiData.priority}`,
    );
  } catch (error) {
    console.error(
      "[AI Autopilot Failure] Failed to process incoming webhook mail:",
      error,
    );
  }
}
