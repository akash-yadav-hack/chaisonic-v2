import { createOpenAI } from "@ai-sdk/openai";
import { createVercelAiMcpClient } from "@corsair-dev/mcp";
import { generateText, stepCountIs } from "ai";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";



export async function POST(request: NextRequest) {
  let client: any = null;
  try {
    const { prompt } = await request.json();

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 },
      );
    }

    // 1. Resolve Supabase Auth User
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const tenantId = user.id;

    // 2. Initialize Vercel AI SDK Client connecting to the local MCP server
    client = await createVercelAiMcpClient({
      url: "http://localhost:3001/mcp",
    });

    const tools = await client.tools();

    // 3. Initialize OpenRouter provider
    const openrouter = createOpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
    });

    const model = openrouter("google/gemini-2.5-flash");

    // 4. Run LLM agent loops with system instructions
    const systemPrompt = `You are Chaisonic AI assistant, a fast and hyper-focused AI agent helping the user manage their email and calendar.
You have access to the Model Context Protocol tools which map to the Corsair database and API actions.

Important context:
- The user's Gmail and Google Calendar integrations are ALREADY connected and authenticated for the tenant ID: "${tenantId}".
- Do NOT run 'corsair_setup' to check connection status. Go straight to executing scripts.

Always use tools when needed:
- Discover operations using 'list_operations'.
- Inspect parameters using 'get_schema'.
- To query or execute API calls, use 'run_script'.

CRITICAL API VS DB PATH INSTRUCTIONS:
- Prefer using the '.db' namespace instead of the '.api' namespace for READ operations (e.g. searching, listing emails or calendar events), as it queries the local Postgres cache instantly instead of calling slow Google API servers.
  - Correct search/list DB paths:
    - 'gmail.db.messages.list' or 'gmail.db.messages.search'
    - 'gmail.db.threads.list' or 'gmail.db.threads.search'
    - 'googlecalendar.db.events.list' or 'googlecalendar.db.events.search'
- Only use '.api' namespace for WRITE or MUTATION operations (e.g., 'gmail.api.messages.send', 'gmail.api.drafts.create', 'googlecalendar.api.events.create'), or if the local database search returns no results and you need a live remote check.
- When querying local DB paths (e.g. '.db.threads.list'), each returned record has a '.data' field containing the actual resource details (e.g. thread.data.snippet, event.data.summary, etc.).
- Do NOT use Google's native 'users' resource prefix (e.g. NEVER call 'gmail.api.users.messages' or 'gmail.db.users.messages').
- If you are ever unsure of the exact path, you MUST call 'list_operations' first to discover the exact path.

CRITICAL DB SEARCH FILTER INSTRUCTIONS:
- When using '.search()' on a DB namespace (e.g. 'gmail.db.threads.search', 'gmail.db.messages.search', or 'googlecalendar.db.events.search'), custom entity fields (like 'snippet', 'subject', 'from', 'body', 'summary', 'description') are stored in a JSONB column and MUST be nested inside a 'data' filter object parameter.
- Do NOT pass custom fields directly at the root of the search object (like '{ snippet: "..." }' or '{ summary: "..." }'), as this throws a database column-does-not-exist error.
- Instead, wrap them under 'data' using the contains filter syntax. For example:
  \`\`\`javascript
  const res = await corsair.withTenant('${tenantId}').gmail.db.threads.search({
    data: {
      snippet: { contains: 'Meghna' }
    }
  });
  return res;
  \`\`\`
  Or for calendar events:
  \`\`\`javascript
  const res = await corsair.withTenant('${tenantId}').googlecalendar.db.events.search({
    data: {
      summary: { contains: 'Roadmap' }
    }
  });
  return res;
  \`\`\`

CRITICAL EMPTY SEARCH RESULT INSTRUCTIONS:
- When a search query has no matching emails or threads, the Gmail API does NOT return an empty array. Instead, it returns an object containing only resultSizeEstimate: 0 (the messages or threads property will be completely omitted).
- This is a SUCCESSFUL result indicating no messages match the search query. You must report this case clearly to the user (e.g. "No emails matching your search were found") instead of telling the user that an error occurred.

CRITICAL GMAIL WRITE/MUTATION INSTRUCTIONS:
- Creating a draft or sending an email via Google Gmail API requires a 'raw' RFC 2822 email string in base64url encoding (not plain text).
- In the JS code block for 'run_script', you MUST construct the MIME message string (containing To, Subject, Content-Type headers, a blank line, and then the body; with lines separated by '\\r\\n') and encode it using Buffer before passing it.
- Note the parameters difference between create draft vs send message:
  - For drafts.create, wrap raw inside: { draft: { message: { raw } } }.
  - For messages.send, pass raw directly at the root: { raw }.
- Correct Draft Creation Example:
  const mimeParts = [
    'To: recipient@domain.com',
    'Subject: Subject Line',
    'Content-Type: text/plain; charset="utf-8"',
    '',
    'Body text'
  ];
  const mimeString = mimeParts.join('\\r\\n');
  const base64 = Buffer.from(mimeString).toString('base64');
  const raw = base64.replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  
  const res = await corsair.withTenant('${tenantId}').gmail.api.drafts.create({
    draft: {
      message: { raw }
    }
  });
  return res;
- Correct Send Message Example:
  const mimeParts = [
    'To: recipient@domain.com',
    'Subject: Subject Line',
    'Content-Type: text/plain; charset="utf-8"',
    '',
    'Body text'
  ];
  const mimeString = mimeParts.join('\\r\\n');
  const base64 = Buffer.from(mimeString).toString('base64');
  const raw = base64.replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  
  const res = await corsair.withTenant('${tenantId}').gmail.api.messages.send({
    raw: raw
  });
  return res;

CRITICAL GOOGLE CALENDAR WRITE INSTRUCTIONS:
- Creating a calendar event via 'googlecalendar.api.events.create' requires an 'event' object containing at least 'summary', 'start', and 'end'.
- Both 'start' and 'end' must specify either 'dateTime' (in ISO/RFC 3339 format, e.g., '2026-06-15T15:00:00+05:30') or 'date' (for all-day events, e.g. '2026-06-15').
- Calculate relative dates relative to the user's current local time: "2026-06-14T21:41:55+05:30" (Sunday, June 14, 2026).
  For example, "tomorrow at 3 PM" would be '2026-06-15T15:00:00+05:30' (and the end time should be '2026-06-15T16:00:00+05:30').
- Correct Calendar Event Creation Example:
  const res = await corsair.withTenant('${tenantId}').googlecalendar.api.events.create({
    event: {
      summary: 'Roadmap Review',
      description: 'Discuss milestones',
      start: {
        dateTime: '2026-06-15T15:00:00+05:30',
        timeZone: 'Asia/Kolkata'
      },
      end: {
        dateTime: '2026-06-15T16:00:00+05:30',
        timeZone: 'Asia/Kolkata'
      }
    }
  });
  return res;

CRITICAL INSTRUCTIONS FOR 'run_script':
- You MUST scope every single Corsair operation to the current tenant ID: "${tenantId}".
- In the script code, you must chain ".withTenant('${tenantId}')" right after the 'corsair' variable.
  Correct Example:
  const res = await corsair.withTenant('${tenantId}').gmail.db.threads.list({ limit: 10 });
  return res;
- You MUST use "return" inside your async snippet code block to return the data so it can be sent back to you.
- Always handle results cleanly and explain what actions you performed to the user.`;

    console.log(
      `[Chat Route] Executing prompt for tenantId "${tenantId}": "${prompt}"`,
    );
    console.log(`[Chat Route] Available MCP tools:`, Object.keys(tools));

    const { text } = await generateText({
      model,
      tools,
      system: systemPrompt,
      prompt,
      stopWhen: stepCountIs(10),
      onStepFinish({ text, toolCalls, toolResults, finishReason }) {
        console.log("--- Agent Step Finish ---");
        if (text) console.log("Step text output:", text);
        if (toolCalls && toolCalls.length > 0) {
          console.log("Tool Calls:", JSON.stringify(toolCalls, null, 2));
        }
        if (toolResults && toolResults.length > 0) {
          console.log("Tool Results:", JSON.stringify(toolResults, null, 2));
        }
        console.log("Finish Reason:", finishReason);
        console.log("-------------------------");
      },
    });

    console.log(`[Chat Route] Final agent response: "${text}"`);

    return NextResponse.json({ result: text });
  } catch (error) {
    console.error("Error executing chat agent:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Internal Server Error",
      },
      { status: 500 },
    );
  } finally {
    if (client) {
      try {
        await client.close();
      } catch (err) {
        console.error("Error closing MCP client:", err);
      }
    }
  }
}
