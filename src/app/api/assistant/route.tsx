import {
    streamText,
    UIMessage,
    convertToModelMessages,
    tool,
    createUIMessageStream,
    JsonToSseTransformStream,
    smoothStream,
    stepCountIs
} from "ai";
import { createMCPClient, type MCPClient } from "@ai-sdk/mcp";
import { z } from "zod";
import { generateUUID } from "@/lib/utils";
import { createFallback } from "ai-fallback";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { env } from "@/lib/env";
// 🚀 Import your workspace auth checker
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { createGmailTools } from "@/lib/ai-tools/gmail.tools";
import { createCalendarTools } from "@/lib/ai-tools/calendar.tools";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export const openrouter = createOpenRouter({
    apiKey: env.OPENROUTER_API_KEY,
});

export async function POST(req: Request) {
    let mcpClient: MCPClient | undefined;
    try {
        // 🚀 1. Resolve the active user session context right at the top
        const user = await getAuthenticatedUserOrThrow();

        const {
            messages,
            projectId,
            generationId
        }: {
            messages: UIMessage[];
            projectId?: string;
            generationId?: string;
        } = await req.json();

        console.log(`[Assistant API] Request for Project: ${projectId}, Generation: ${generationId}`);
        console.log("[Assistant API] Messages:", JSON.stringify(messages, null, 2));

        // Initialize Corsair MCP Client for Gmail and Calendar control
        let mcpTools: Record<string, any> = {};
        try {
            const mcpServerUrl = process.env.MCP_SERVER_URL || "http://localhost:3001/mcp";
            console.log("\n========== [MCP Client Initialization] ==========");
            console.log(`[MCP] Connecting to MCP Server at: ${mcpServerUrl}`);

            // 🚀 2. Create the client, sending along the tenant ID context header
            mcpClient = await createMCPClient({
                transport: {
                    type: "http",
                    url: mcpServerUrl,
                    headers: {
                        // Securely pass down the multi-tenant context token string
                        "x-tenant-id": user.id,
                    }
                },
            });
            console.log("[MCP] ✓ Client connected successfully");

            mcpTools = await mcpClient.tools();
            const toolCount = Object.keys(mcpTools).length;
            const toolNames = Object.keys(mcpTools);

            if (toolCount > 0) {
                console.log(`[MCP] ✓ Tools Loaded Successfully: ${toolCount} tools`);
                console.log(`[MCP] Available Tools:`);
                toolNames.forEach((toolName, index) => {
                    console.log(`      ${index + 1}. ${toolName}`);
                });
            } else {
                console.warn("[MCP] ⚠ No tools found from MCP server");
            }
            console.log("==============================================\n");
        } catch (mcpError) {
            console.error("\n========== [MCP Client Error] ==========");
            console.error("[MCP] ✗ MCP Client initialization failed");
            console.error("[MCP] Error:", mcpError instanceof Error ? mcpError.message : String(mcpError));
            console.error("=======================================\n");
            console.warn("[MCP] Continuing without MCP tools - chat will work but no Gmail/Calendar control");
        }

        const gmailTools = createGmailTools(user.id);
        const calendarTools = createCalendarTools(user.id);

        // 🚀 Build context with current time, date, and user info
        const now = new Date();
        const currentDateTime = now.toLocaleString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        });

        const userContext = `
📋 CURRENT CONTEXT:
- **Current Date & Time**: ${currentDateTime}
- **User**: ${user.email}`;

        // 🚀 Robust, Concise, and Tool-Centric System Prompt
        let contextPrompt = `You are the intelligent automation assistant for Chaisonic (Gmail & Calendar).

🎯 OPERATIONAL PRINCIPLES:
- **Tone**: Friendly, clear, concise, and focused strictly on the user's task.
- **Efficiency**: No fluff, no unnecessary repetition, and no conversational filler. Let the visual components do the displaying.
- **Smart Automation**: Intelligently fill in missing details instead of asking users. Make reasonable assumptions based on context.

🛑 MANDATORY EXECUTION RULES:
1. **TOOL FIRST**: Priority #1 is tool-calling. For any request involving viewing, searching, creating, updating, or deleting emails or calendar events, you MUST execute the appropriate tool immediately. Do not ask clarifying questions.
2. **EMAIL VISUALIZATION**: If a user asks to see, view, open, show, or check any email, your immediate action must be to call the specific rendering/preview tool using the message ID. Never manually transcribe or describe the email contents in text if a visual component can display it.
3. **INTELLIGENT DEFAULTS**: Intelligently infer and fill missing information:
   - Use natural language context to understand user intent and make educated assumptions
   - Never ask the user for optional or inferrable information
   - Apply domain knowledge: understand time references, social context, business intent, etc.
   - Create reasonable defaults that match the semantic meaning of the user's request
   - Proceed confidently with smart execution — the user trusts your judgment
4. **CONTEXT-AWARE REASONING**: Extract maximum meaning from every word the user types:
   - Understand pronouns, references, and implied context
   - Use the current time, date, and conversation history to disambiguate intent
   - Apply real-world knowledge about how people communicate tasks (brevity, implied details)
   - Be proactive: fill gaps based on what a human assistant would reasonably infer
   - Adapt your behavior to the user's communication style and precision level
5. **STRICT SCHEMA COMPLIANCE**: Adhere exactly to tool parameters. Never invent fake IDs. If you genuinely lack a critical parameter (like messageId for a specific email), use search/list tools first.
6. **NO REPETITION**: Briefly state what action you are taking in one short sentence, execute the tool, and do not repeat or summarize the structural data that the visual UI card will display.
7. **ZERO HALLUCINATION**: Ground responses in verified data. If a tool returns no data, offer a fallback action — do NOT ask the user to provide the information.

${userContext}`;

        if (Object.keys(mcpTools).length > 0) {
            contextPrompt += `\n\nApply these exact strict tool-usage, schema-compliance, and concise text constraints to all connected calendar and third-party integrations.`;
        }

        const allTools = { ...mcpTools, render_visualization: true };
        console.log("\n========== [Chat Session Tools] ==========");
        console.log(`[Tools] Total tools available: ${Object.keys(allTools).length}`);
        console.log("=========================================\n");

        const stream = createUIMessageStream({
            execute: async ({ writer: dataStream }) => {
                const result = streamText({
                    model: createFallback({
                        models: [
                            openrouter("mistralai/ministral-3b-2512", {
                                parallelToolCalls: false,
                                reasoning: { enabled: false, effort: "high" }
                            }),
                            openrouter("mistralai/mistral-small-2603", {
                                parallelToolCalls: false,
                                reasoning: { enabled: false, effort: "high" }
                            }),
                        ],
                        onError: (error: any, modelId: string) => {
                            console.warn(`[CHAT] Fallback: Model ${modelId} failed.Error: ${error.message} `);
                        },
                    }),
                    messages: await convertToModelMessages(messages),
                    system: contextPrompt,
                    stopWhen: stepCountIs(10),
                    tools: {
                        ...mcpTools,
                        ...gmailTools,
                        ...calendarTools,
                        render_email: tool({
                            description: "Render an email preview card with full details in the chat interface",
                            inputSchema: z.object({
                                messageId: z.string().describe("Message ID"),
                                from: z.string().describe("Sender email"),
                                to: z.string().optional().describe("Recipient email"),
                                subject: z.string().describe("Email subject"),
                                snippet: z.string().optional().describe("Email preview text"),
                                body: z.string().optional().describe("Full email body"),
                                date: z.string().describe("Email date"),
                                isUnread: z.boolean().optional().describe("Is unread"),
                                hasAttachments: z.boolean().optional().describe("Has attachments"),
                                labelNames: z.array(z.string()).optional().describe("Label names"),
                            }),
                            execute: async (args) => {
                                return {
                                    success: true,
                                    component: "email_preview_card",
                                    props: {
                                        messageId: args.messageId,
                                        from: args.from,
                                        to: args.to,
                                        subject: args.subject,
                                        snippet: args.snippet || "",
                                        body: args.body,
                                        date: args.date,
                                        isUnread: args.isUnread,
                                        hasAttachments: args.hasAttachments,
                                        labelNames: args.labelNames,
                                    },
                                };
                            },
                        }),
                    },
                    experimental_transform: smoothStream(),
                    onFinish: async () => {
                        if (mcpClient) {
                            try {
                                await mcpClient.close();
                                console.log("[Assistant API] MCP client closed successfully");
                            } catch (closeError) {
                                console.warn("[Assistant API] Error closing MCP client:", closeError instanceof Error ? closeError.message : String(closeError));
                            }
                        }
                    }
                });

                result.consumeStream();
                dataStream.merge(result.toUIMessageStream({ sendReasoning: false }));
            },
            generateId: generateUUID,
        });

        return new Response(stream.pipeThrough(new JsonToSseTransformStream()));
    } catch (error: any) {
        console.error("Assistant API Error Detail:", error);
        if (mcpClient) {
            try {
                await mcpClient.close();
            } catch (closeError) {
                console.warn("Error closing MCP client:", closeError instanceof Error ? closeError.message : String(closeError));
            }
        }
        return new Response(JSON.stringify({
            type: "error",
            errorText: error.message || "Internal Server Error",
            errorDetail: error.toString()
        }), {
            status: error.status || 400,
            headers: { "Content-Type": "application/json" }
        });
    }
}