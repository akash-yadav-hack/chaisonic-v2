import { and, eq, sql } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { corsairEntities } from "@/db/schema";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { createOpenAI } from "@ai-sdk/openai";
import { generateObject } from "ai";
import { z } from "zod";

const openrouter = createOpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

type PriorityLevel = "HIGH" | "MEDIUM" | "LOW";
type Category = "INBOX" | "VIP" | "NEWSLETTER" | "ARCHIVE";

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const { threadId, subject, snippet, body } = await request.json();

    if (!threadId || !snippet) {
      return NextResponse.json(
        { success: false, error: "Missing threadId or snippet" },
        { status: 400 },
      );
    }

    const systemCategories = ["INBOX", "VIP", "NEWSLETTER", "ARCHIVE"];

    const prompt = `
      Analyze this email and help the user respond efficiently:
      Subject: ${subject || "No Subject"}
      Content: ${snippet}
      ${body ? `Full Body: ${body.substring(0, 500)}` : ""}

      Perform tasks:
      1. Determine Priority from: HIGH, MEDIUM, LOW
         - HIGH: Urgent, action-required, from important contacts
         - MEDIUM: Regular business or personal emails
         - LOW: Marketing, promotional, or subscription content
      2. Classify into Category (MUST be uppercase): ${systemCategories.join(", ")}
         - INBOX: Regular business or personal emails
         - VIP: From important contacts or marked as VIP
         - NEWSLETTER: Marketing, promotional, or subscription content
         - ARCHIVE: Already processed or archived emails
      3. Create a clear summary (1-2 sentences max)
      4. Generate 3 quick reply options (professional, casual, action-oriented)
    `;

    const { object: aiData } = await generateObject({
      model: openrouter("mistralai/mistral-nemo"),
      schema: z.object({
        priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
        category: z.enum(["INBOX", "VIP", "NEWSLETTER", "ARCHIVE"]),
        summary: z.string().describe("Clear summary of email's main purpose"),
        smartReplies: z
          .array(z.string())
          .length(3)
          .describe("Three quick reply suggestions"),
      }),
      prompt: prompt,
    });

    const resolvedCategory = aiData.category as Category;
    const resolvedPriority = aiData.priority as PriorityLevel;

    const aiDraft = `${aiData.smartReplies[0]}\n\n---\n\nBest regards`;

    // Update metadata for all entities with this threadId
    await db
      .update(corsairEntities)
      .set({
        metadata: sql`jsonb_set(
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
        ) || jsonb_build_object('suggestedReplies', ${JSON.stringify(aiData.smartReplies)})`,
      })
      .where(
        and(
          eq(corsairEntities.entityType, "messages"),
          sql`(${corsairEntities.data}->>'threadId') = ${threadId}`,
        ),
      );

    return NextResponse.json({
      success: true,
      data: {
        summary: aiData.summary,
        draft: aiDraft,
        replies: aiData.smartReplies,
        priority: aiData.priority,
        category: aiData.category,
      },
    });
  } catch (error) {
    console.error("AI generate failed:", error);
    const errMsg =
      error instanceof Error ? error.message : "Failed to generate AI content";

    return NextResponse.json(
      { success: false, error: errMsg },
      { status: 500 },
    );
  }
}
