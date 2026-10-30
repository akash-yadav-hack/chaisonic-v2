export const dynamic = "force-dynamic";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { corsair } from "@/server/corsair";
import type { Attendee, EventStatus, Transparency } from "@/types";

const createEventSchema = z.object({
  summary: z.string().min(1),
  description: z.string().optional(),
  location: z.string().optional(),
  start: z.object({
    dateTime: z.string().optional(),
    date: z.string().optional(),
    timeZone: z.string().optional(),
  }),
  end: z.object({
    dateTime: z.string().optional(),
    date: z.string().optional(),
    timeZone: z.string().optional(),
  }),
  attendees: z
    .array(
      z.object({
        email: z.string().email(),
        displayName: z.string().optional(),
        optional: z.boolean().optional(),
      })
    )
    .optional(),
  sendUpdates: z.enum(["all", "externalOnly", "none"]).optional(),
  sendEmails: z.boolean().optional().default(true),
  conferenceDataVersion: z.number().optional(),
  colorId: z.string().optional(),
  colorTag: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const body = await request.json();

    const validatedData = createEventSchema.parse(body);

    // Create event via Corsair
    const tenant = corsair.withTenant(user.id);
    const timezone = "UTC";

    const attendeesList = validatedData.attendees?.map((a) => ({
      email: a.email,
      ...(a.displayName && { displayName: a.displayName }),
      ...(a.optional !== undefined && { optional: a.optional }),
    }));

    const createdEvent = await tenant.googlecalendar.api.events.create({
      calendarId: "primary",
      event: {
        summary: validatedData.summary,
        description: validatedData.description,
        location: validatedData.location,
        start: {
          dateTime: validatedData.start.dateTime,
          timeZone: validatedData.start.dateTime ? (validatedData.start.timeZone || timezone) : undefined,
        },
        end: {
          dateTime: validatedData.end.dateTime,
          timeZone: validatedData.end.dateTime ? (validatedData.end.timeZone || timezone) : undefined,
        },
        ...(attendeesList && attendeesList.length > 0 && { attendees: attendeesList }),
        ...(validatedData.colorId && { colorId: validatedData.colorId }),
      },
      sendUpdates: "all",
      sendNotifications: true,
      ...(validatedData.conferenceDataVersion && { conferenceDataVersion: validatedData.conferenceDataVersion }),
    });

    // Send invitation emails via Gmail API (if enabled)
    if (validatedData.sendEmails && createdEvent.attendees && createdEvent.attendees.length > 0) {
      const organizerEmail = createdEvent.organizer?.email || user.email || "unknown";
      const organizerName = createdEvent.organizer?.displayName || "Organizer";
      const eventLink = createdEvent.htmlLink || `https://calendar.google.com/calendar/u/0/r/event/${createdEvent.id}`;

      for (const attendee of createdEvent.attendees) {
        if (!attendee.email) continue;

        const emailBody = `
<html>
  <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h2 style="color: #1f2937;">You're invited to: ${createdEvent.summary}</h2>

    <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
      <p><strong>When:</strong> ${createdEvent.start?.dateTime || createdEvent.start?.date} to ${createdEvent.end?.dateTime || createdEvent.end?.date}</p>
      ${createdEvent.location ? `<p><strong>Where:</strong> ${createdEvent.location}</p>` : ""}
      <p><strong>Organizer:</strong> ${organizerName} (${organizerEmail})</p>
    </div>

    ${createdEvent.description ? `<p><strong>Description:</strong></p><p>${createdEvent.description}</p>` : ""}

    <p style="margin-top: 24px;">
      <a href="${eventLink}" style="display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View in Calendar</a>
    </p>

    <p style="color: #666; font-size: 14px; margin-top: 24px;">
      You were invited as ${attendee.email}
    </p>
  </body>
</html>
        `;

        await tenant.gmail.api.messages.send({
          userId: "me",
          raw: Buffer.from(
            `To: ${attendee.email}\r\n` +
            `From: ${organizerEmail}\r\n` +
            `Subject: Invitation: ${createdEvent.summary}\r\n` +
            `Content-Type: text/html; charset="UTF-8"\r\n` +
            `\r\n` +
            emailBody
          ).toString("base64"),
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: createdEvent,
      error: null,
    });
  } catch (error) {
    console.error("Event creation failed:", error);
    const message = error instanceof Error ? error.message : "Failed to create event";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: error instanceof z.ZodError ? 400 : 500 }
    );
  }
}
