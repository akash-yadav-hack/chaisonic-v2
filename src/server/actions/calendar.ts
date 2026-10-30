"use server";

import { generateObject } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";

const openrouter = createOpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

const summarySchema = z.object({
  summary: z.string().describe("2-3 sentence executive summary of the event"),
  keyPoints: z
    .array(z.string())
    .describe("Main discussion points and key topics"),
  agenda: z
    .array(z.string())
    .describe("Ordered list of agenda items or topics to cover"),
  deadlines: z
    .array(z.string())
    .describe("Any deadlines, due dates, or time-sensitive items mentioned"),
  prepNotes: z
    .array(z.string())
    .describe("Preparation tasks and notes for attendees"),
});

export type EventSummary = z.infer<typeof summarySchema>;

export async function generateEventSummary(
  title: string,
  description?: string,
  attendees?: any[]
): Promise<EventSummary> {
  await getAuthenticatedUserOrThrow();

  if (!title && !description) {
    throw new Error("Event title or description required");
  }

  const summaryPrompt = `You are an AI assistant helping with meeting preparation. Analyze the following event and provide structured information.

Event Title: ${title || "Untitled Event"}
Description: ${description || "No description provided"}
${attendees && attendees.length > 0 ? `Attendees: ${attendees.map((a: any) => a.displayName || a.email).join(", ")}` : ""}

Provide a comprehensive meeting summary with key points, agenda items, any deadlines mentioned, and preparation notes.`;

  const apiKey = process.env.OPENROUTER_API_KEY;
  const isKeyMissingOrPlaceholder =
    !apiKey ||
    apiKey === "YOUR_REAL_OPENROUTER_KEY" ||
    apiKey.trim() === "";

  if (isKeyMissingOrPlaceholder) {
    return {
      summary: `${title}: ${description || "No description provided."}`,
      keyPoints: [title, "Add OPENROUTER_API_KEY in .env.local to enable full AI summaries."],
      agenda: ["Review meeting topics", "Discuss action items"],
      deadlines: [],
      prepNotes: ["Verify event details with attendees"],
    };
  }

  try {
    const { object: summaryData } = await generateObject({
      model: openrouter("mistralai/mistral-nemo"),
      schema: summarySchema,
      prompt: summaryPrompt,
    });

    return summaryData;
  } catch (error) {
    console.error("Summary generation failed:", error);
    return {
      summary: `${title}: ${description || "No description provided."}`,
      keyPoints: [title],
      agenda: [],
      deadlines: [],
      prepNotes: ["AI summary unavailable. Check your OpenRouter API key."],
    };
  }
}
