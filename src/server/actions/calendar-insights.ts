"use server";

import { generateObject } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { db } from "@/db";
import { corsairEntities, corsairAccounts } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { subDays } from "date-fns";

const openrouter = createOpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

const insightsSchema = z.object({
  healthScore: z.number().min(0).max(100).describe("Overall calendar health score (0-100)"),
  totalMeetings: z.number().describe("Number of meetings in the analyzed period"),
  avgMeetingsPerDay: z.number().describe("Average meetings per day"),
  totalFocusTime: z.number().describe("Total free/focus time in hours"),
  burnoutRisk: z
    .enum(["low", "medium", "high"])
    .describe("Burnout risk level based on meeting density"),
  burnoutWarning: z
    .string()
    .optional()
    .describe("Specific warning message if burnout risk is high or medium"),
  suggestedFocusBlocks: z
    .array(
      z.object({
        day: z.string().describe("Day of the week"),
        time: z.string().describe("Suggested time block (e.g., '9:00 AM - 11:00 AM')"),
        duration: z.number().describe("Duration in hours"),
      })
    )
    .describe("Suggested focus time blocks"),
  productivityTrends: z.array(z.string()).describe("Observations about calendar patterns and productivity"),
  recommendations: z
    .array(z.string())
    .describe("Actionable recommendations to improve calendar health"),
});

export type CalendarInsights = z.infer<typeof insightsSchema>;

export async function analyzeCalendarHealth(): Promise<CalendarInsights> {
  const user = await getAuthenticatedUserOrThrow();
  const tenantId = user.id;

  // Fetch events from the last 30 days
  const thirtyDaysAgo = subDays(new Date(), 30).toISOString();

  const events = await db
    .select({
      summary: sql<string>`COALESCE(${corsairEntities.data}->>'summary', '(No Title)')`,
      startDateTime: sql<string | null>`${corsairEntities.data}->'start'->>'dateTime'`,
      startDate: sql<string | null>`${corsairEntities.data}->'start'->>'date'`,
      endDateTime: sql<string | null>`${corsairEntities.data}->'end'->>'dateTime'`,
      endDate: sql<string | null>`${corsairEntities.data}->'end'->>'date'`,
    })
    .from(corsairEntities)
    .innerJoin(corsairAccounts, eq(corsairEntities.accountId, corsairAccounts.id))
    .where(
      and(
        eq(corsairAccounts.tenantId, tenantId),
        eq(corsairEntities.entityType, "events"),
        sql`COALESCE(
          (${corsairEntities.data}->'start'->>'dateTime'),
          (${corsairEntities.data}->'start'->>'date')
        ) >= ${thirtyDaysAgo}`
      )
    );

  // Calculate metrics
  const totalMeetings = events.length;
  const uniqueDays = new Set(
    events.map((e) => {
      const dateStr = e.startDateTime?.split("T")[0] || e.startDate;
      return dateStr;
    })
  ).size;

  const avgMeetingsPerDay = uniqueDays > 0 ? totalMeetings / uniqueDays : 0;

  // Calculate total focus time (assuming 8 hour workday, 5 days a week)
  const workingDays = 30 / 7 * 5; // Approximate working days in 30 days
  const meetingHours = totalMeetings * 0.5; // Assume average 30 min meetings
  const totalFocusTime = Math.max(0, workingDays * 8 - meetingHours);

  // Build analysis prompt
  const eventsList = events
    .slice(0, 20) // Limit to last 20 events for prompt
    .map((e) => {
      const dateTime = e.startDateTime || e.startDate;
      return `- ${e.summary} (${dateTime})`;
    })
    .join("\n");

  const analysisPrompt = `Analyze this calendar data for the past 30 days and provide health insights:

Total Meetings: ${totalMeetings}
Average Meetings Per Day: ${avgMeetingsPerDay.toFixed(1)}
Total Focus Time Available: ${totalFocusTime.toFixed(1)} hours
Working Days Analyzed: ${uniqueDays}

Recent Events:
${eventsList}

Provide:
1. Health score (0-100) based on meeting-to-focus-time ratio
2. Burnout risk assessment (low/medium/high)
3. Specific warning if burnout risk detected
4. Suggested focus time blocks with optimal times
5. Observations about productivity patterns
6. Actionable recommendations

Consider that high meeting density (>4 meetings/day) indicates burnout risk.
Focus blocks should be realistic and based on actual calendar patterns.`;

  try {
    const { object: insights } = await generateObject({
      model: openrouter("google/gemini-2.5-flash"),
      schema: insightsSchema,
      prompt: analysisPrompt,
    });

    return {
      ...insights,
      totalMeetings,
      avgMeetingsPerDay: Math.round(avgMeetingsPerDay * 10) / 10,
      totalFocusTime: Math.round(totalFocusTime * 10) / 10,
    };
  } catch (error) {
    console.error("Calendar health analysis failed:", error);
    throw new Error(
      error instanceof Error ? error.message : "Failed to analyze calendar health"
    );
  }
}
