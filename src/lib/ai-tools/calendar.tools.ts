import { tool } from "ai";
import { z } from "zod";
import {
  getCalendarAvailabilityAction,
  listEventsAction,
  getEventAction,
  createEventAction,
  updateEventAction,
  deleteEventAction,
} from "@/actions/calendar.actions";

export const createCalendarTools = (userId: string) => ({
  render_event_preview: tool({
    description: "Render an interactive calendar event preview component in the chat UI window for full scannability.",
    inputSchema: z.object({
      eventId: z.string().describe("The calendar event ID to display"),
      calendarId: z.string().optional().describe("Calendar ID (defaults to primary)"),
    }),
    execute: async (args) => {
      const result = await getEventAction(userId, {
        eventId: args.eventId,
        calendarId: args.calendarId,
      });

      if (!result.success) return { success: false, error: result.error };

      const event = result.data;
      const startTime = event?.start?.dateTime || event?.start?.date || "";

      return {
        success: true,
        data: {
          type: "event_display",
          eventId: args.eventId,
          summary: event?.summary || "No Title",
          description: event?.description || "",
          location: event?.location || "",
          startTime,
          endTime: event?.end?.dateTime || event?.end?.date || "",
          attendees: (event?.attendees || []).map((a: any) => ({
            email: a.email,
            displayName: a.displayName,
            responseStatus: a.responseStatus,
            optional: a.optional,
          })),
          organizer: event?.organizer?.email || "Unknown",
          status: event?.status || "confirmed",
          visibility: event?.visibility || "default",
          transparency: event?.transparency || "opaque",
          htmlLink: event?.htmlLink,
        },
        message: `Here's the event details for "${event?.summary || "No Title"}".`,
      };
    },
  }),

  get_calendar_availability: tool({
    description: "Check free/busy availability windows for a calendar across a specified time boundary.",
    inputSchema: z.object({
      timeMin: z.string().describe("ISO/RFC3339 start boundary stamp (e.g., 2026-06-18T08:00:00Z)"),
      timeMax: z.string().describe("ISO/RFC3339 end boundary stamp (e.g., 2026-06-18T18:00:00Z)"),
      timeZone: z.string().optional().describe("Target context time zone location identifier"),
    }),
    execute: async (args) => {
      const result = await getCalendarAvailabilityAction(userId, args);
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: "Calendar availability blocks retrieved." };
    },
  }),

  list_events: tool({
    description: "List scheduled events off a calendar directory filtering with optional lookup targets.",
    inputSchema: z.object({
      calendarId: z.string().optional().describe("Calendar container ID path"),
      timeMin: z.string().optional().describe("ISO/RFC3339 lower date limit string"),
      timeMax: z.string().optional().describe("ISO/RFC3339 upper date limit string"),
      timeZone: z.string().optional().describe("Output conversion layout timezone standard"),
      maxResults: z.number().optional().describe("Maximum events slice window (1-250)"),
      orderBy: z.enum(["startTime", "updated"]).optional().describe("Sequence sorting field parameter"),
      q: z.string().optional().describe("Text lookup search query"),
      singleEvents: z.boolean().optional().describe("Expand multi-day recurring sequences down into single items"),
    }),
    execute: async (args) => {
      const result = await listEventsAction(userId, args);
      if (!result.success) return { success: false, error: result.error };
      return {
        success: true,
        data: result.data,
        message: `Retrieved ${result.data?.items?.length || 0} events out of the calendar.`,
      };
    },
  }),

  get_event: tool({
    description: "Fetch comprehensive parameters regarding an explicit calendar event record instance.",
    inputSchema: z.object({
      eventId: z.string().describe("Target unique event instance identifier string"),
      calendarId: z.string().optional().describe("Calendar collection target lookup context"),
    }),
    execute: async (args) => {
      const result = await getEventAction(userId, args);
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: "Event detailed record tree parsed successfully." };
    },
  }),

  create_event: tool({
    description: "Provision and schedule a fresh upcoming calendar event tracking row.",
    inputSchema: z.object({
      summary: z.string().describe("Event display header title text line"),
      description: z.string().optional().describe("Markdown or raw description overview paragraphs"),
      location: z.string().optional().describe("Room title string or physical location coordinates"),
      startTime: z.string().describe("Start boundary in RFC3339 format or plain date string (e.g. 2026-06-20T10:00:00Z)"),
      endTime: z.string().describe("End boundary in RFC3339 format or plain date string (e.g. 2026-06-20T11:00:00Z)"),
      attendees: z.array(z.object({
        email: z.string().describe("Target invite recipient email address"),
        displayName: z.string().optional().describe("Display title alias for the participant"),
        optional: z.boolean().optional().describe("Mark if attendance is optional"),
      })).optional(),
      calendarId: z.string().optional().describe("Target calendar bucket ID reference mapping"),
      visibility: z.enum(["default", "public", "private", "confidential"]).optional(),
      sendUpdates: z.enum(["all", "externalOnly", "none"]).optional(),
    }),
    execute: async (args) => {
      const result = await createEventAction(userId, {
        calendarId: args.calendarId,
        summary: args.summary,
        description: args.description,
        location: args.location,
        start: args.startTime.includes("T") ? { dateTime: args.startTime } : { date: args.startTime },
        end: args.endTime.includes("T") ? { dateTime: args.endTime } : { date: args.endTime },
        attendees: args.attendees,
        visibility: args.visibility,
        sendUpdates: args.sendUpdates,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: `Event "${args.summary}" provisioned successfully.` };
    },
  }),

  update_event: tool({
    description: "Modify parameters across an existing scheduled calendar event target.",
    inputSchema: z.object({
      eventId: z.string().describe("Target event record identifier target string"),
      summary: z.string().optional().describe("Updated header display text title line"),
      description: z.string().optional().describe("Updated summary description context text"),
      location: z.string().optional().describe("Updated location destination string value"),
      startTime: z.string().optional().describe("New RFC3339 start time boundary layout location"),
      endTime: z.string().optional().describe("New RFC3339 end time boundary layout location"),
      attendees: z.array(z.object({
        email: z.string().describe("Participant context target email address string value"),
        displayName: z.string().optional().describe("Participant custom naming layout string value"),
        optional: z.boolean().optional().describe("Is tracking optional"),
      })).optional(),
      calendarId: z.string().optional().describe("Calendar collection instance reference context map"),
      sendUpdates: z.enum(["all", "externalOnly", "none"]).optional(),
    }),
    execute: async (args) => {
      const result = await updateEventAction(userId, {
        eventId: args.eventId,
        calendarId: args.calendarId,
        summary: args.summary,
        description: args.description,
        location: args.location,
        start: args.startTime ? (args.startTime.includes("T") ? { dateTime: args.startTime } : { date: args.startTime }) : undefined,
        end: args.endTime ? (args.endTime.includes("T") ? { dateTime: args.endTime } : { date: args.endTime }) : undefined,
        attendees: args.attendees,
        sendUpdates: args.sendUpdates,
      });
      if (!result.success) return { success: false, error: result.error };
      return { success: true, data: result.data, message: "Calendar event properties patched cleanly." };
    },
  }),

  delete_event: tool({
    description: "Remove and cancel a calendar event tracking entry row entirely.",
    inputSchema: z.object({
      eventId: z.string().describe("Target cancellation event instance identifier mapping"),
      calendarId: z.string().optional().describe("Calendar target partition tracking root link"),
      sendUpdates: z.enum(["all", "externalOnly", "none"]).optional().describe("Dispatch cancellation notices"),
    }),
    execute: async (args) => {
      const result = await deleteEventAction(userId, args);
      if (!result.success) return { success: false, error: result.error };
      return { success: true, message: "Event dropped from database registry lines successfully." };
    },
  }),
});