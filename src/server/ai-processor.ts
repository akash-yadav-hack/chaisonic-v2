import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { generateObject } from "ai";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { corsairEntities } from "@/db/schema";

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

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

    const prompt = `
      You are a ruthlessly efficient executive assistant managing email for a very busy professional.
      Your job is to PROTECT their attention — not every email deserves it.
      Think like a senior chief of staff who filters aggressively.

      INCOMING EMAIL:
      From: ${sender}
      Subject: ${subject}
      Content: ${snippet}

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      TASK 1 — PRIORITY (default to LOW unless there is real signal)
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      HIGH   → There is a clear deadline, a specific actionable request, or it is from someone important with a real ask.
      MEDIUM → Genuine correspondence from a real person with something meaningful to say or ask.
      LOW    → Anything that does not require the user's time or action.

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      TASK 2 — CATEGORY (choose exactly one, MUST be uppercase)
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      VIP        → From a key person or contains truly time-critical information with real substance.
      IMPORTANT  → A legitimate email with a clear topic or request worth reading, but not top-tier urgent.
      INBOX      → General readable correspondence that is relevant but routine.
      NEWSLETTER → Subscription-based content: digests, product updates, curated email lists, editorial content. Intentionally sent to many recipients.
      SPAM       → No real meaning or intent — meaningless content, unsolicited promotions, scams, or bot-generated mail.
      ARCHIVE    → Automated receipts, order confirmations, system notifications — useful for reference but needs no reply.

      IMPORTANT RULES:
      — Protect the user's attention. Do not escalate unless there is genuine signal.
      — Do NOT label something urgent or attention-needed just because it is unclear.
      — Only assign "VIP" if you have strong evidence of importance.
      — When in doubt, go lower priority, not higher.

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      TASK 3 — SUMMARY (2-3 bullet points)
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      — Use clean UTF bullet characters (• or —). No Markdown.
      — Be direct and factual: what does this email say, what does it want, is there a deadline?
      — If the content has no real meaning, say so clearly and briefly.

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      TASK 4 — 3 SMART REPLIES
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      — Three short, human-sounding replies that fit the email's actual context and tone.
      — No robotic phrases.

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      TASK 5 — DRAFT REPLY
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      — Write a complete, human-sounding reply. Natural, clean, professional.
      — No template placeholders like [Name] or [Your Name].
      — Use clear paragraph breaks. No Markdown syntax.
      — For spam/gibberish, write a polite one-liner requesting clarification.
    `;

    const { object: aiData } = await generateObject({
      model: openrouter("mistralai/mistral-nemo"),
      schema: z.object({
        priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
        category: z.enum([
          "INBOX",
          "VIP",
          "IMPORTANT",
          "NEWSLETTER",
          "ARCHIVE",
          "SPAM",
        ]),
        summary: z
          .string()
          .describe(
            "2-3 bullet points using UTF bullets, no markdown, factual and direct",
          ),
        smartReplies: z
          .array(z.string())
          .length(3)
          .describe("Three human-like, context-aware quick reply suggestions"),
        aiDraft: z
          .string()
          .describe(
            "A clean, empathetic, complete draft reply with paragraph breaks, no placeholders",
          ),
      }),
      prompt: prompt,
    });

    console.log(
      "[AI Processor] Generated AI Triage Output:",
      JSON.stringify(aiData, null, 2),
    );

    const resolvedCategory = aiData.category;
    const resolvedPriority = aiData.priority;
    const aiDraft = aiData.aiDraft;

    // Build AI-derived labelIds: category label + always keep INBOX (max 3, deduped)
    const aiLabelIds: string[] = [resolvedCategory, "INBOX"];
    const finalLabelIds = [...new Set(aiLabelIds)].slice(0, 3);

    // 3a. Update data->labelIds for the specific message (fast indexed lookup by entityId)
    await db
      .update(corsairEntities)
      .set({
        data: sql`jsonb_set(
          ${corsairEntities.data},
          '{labelIds}',
          ${JSON.stringify(finalLabelIds)}::jsonb
        )`,
      })
      .where(
        and(
          eq(corsairEntities.entityType, "messages"),
          eq(corsairEntities.entityId, messageId),
        ),
      );

    // 3b. Update metadata for all messages in the same thread
    await db
      .update(corsairEntities)
      .set({
        metadata: sql`jsonb_set(
          jsonb_set(
            jsonb_set(
              jsonb_set(
                jsonb_set(
                  coalesce(${corsairEntities.metadata}, '{}'::jsonb),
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
      `[AI Autopilot Success] Processed mail ${messageId}: Priority=${aiData.priority} | Category=${resolvedCategory} | Labels=${finalLabelIds.join(", ")}`,
    );
  } catch (error) {
    console.error(
      "[AI Autopilot Failure] Failed to process incoming webhook mail:",
      error,
    );
  }
}
