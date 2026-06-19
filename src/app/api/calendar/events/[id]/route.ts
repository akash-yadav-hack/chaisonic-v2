import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";
import { corsair } from "@/server/corsair";

const updateEventSchema = z.object({
  summary: z.string().optional(),
  description: z.string().optional(),
  location: z.string().optional(),
  start: z
    .object({
      dateTime: z.string().optional(),
      date: z.string().optional(),
      timeZone: z.string().optional(),
    })
    .optional(),
  end: z
    .object({
      dateTime: z.string().optional(),
      date: z.string().optional(),
      timeZone: z.string().optional(),
    })
    .optional(),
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

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const { id: eventId } = await params;
    const body = await request.json();

    const validatedData = updateEventSchema.parse(body);

    const tenant = corsair.withTenant(user.id);

    const updatedEvent = await tenant.googlecalendar.api.events.update({
      calendarId: "primary",
      id: eventId,
      event: {
        summary: validatedData.summary,
        description: validatedData.description,
        location: validatedData.location,
        start: validatedData.start,
        end: validatedData.end,
        ...(validatedData.attendees && validatedData.attendees.length > 0 && {
          attendees: validatedData.attendees.map((a) => ({
            email: a.email,
            displayName: a.displayName,
            optional: a.optional,
          })),
        }),
        ...(validatedData.colorId && { colorId: validatedData.colorId }),
      },
      sendUpdates: "all",
      sendNotifications: true,
      ...(validatedData.conferenceDataVersion && { conferenceDataVersion: validatedData.conferenceDataVersion }),
    });

    // Send invitation emails via Gmail API for updated event (if enabled)
    if (validatedData.sendEmails && updatedEvent.attendees && updatedEvent.attendees.length > 0) {
      const organizerEmail = updatedEvent.organizer?.email || user.email || "unknown";
      const organizerName = updatedEvent.organizer?.displayName || "Organizer";
      const eventLink = updatedEvent.htmlLink || `https://calendar.google.com/calendar/u/0/r/event/${updatedEvent.id}`;

      for (const attendee of updatedEvent.attendees) {
        if (!attendee.email) continue;

        const emailBody = `
<html>
  <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h2 style="color: #1f2937;">Event updated: ${updatedEvent.summary}</h2>

    <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
      <p><strong>When:</strong> ${updatedEvent.start?.dateTime || updatedEvent.start?.date} to ${updatedEvent.end?.dateTime || updatedEvent.end?.date}</p>
      ${updatedEvent.location ? `<p><strong>Where:</strong> ${updatedEvent.location}</p>` : ""}
      <p><strong>Organizer:</strong> ${organizerName} (${organizerEmail})</p>
    </div>

    ${updatedEvent.description ? `<p><strong>Description:</strong></p><p>${updatedEvent.description}</p>` : ""}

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
            `Subject: Updated: ${updatedEvent.summary}\r\n` +
            `Content-Type: text/html; charset="UTF-8"\r\n` +
            `\r\n` +
            emailBody
          ).toString("base64"),
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: updatedEvent,
      error: null,
    });
  } catch (error) {
  console.error("Event update failed:", error);
  const message = error instanceof Error ? error.message : "Failed to update event";
  return NextResponse.json(
    { success: false, data: null, error: message },
    { status: error instanceof z.ZodError ? 400 : 500 }
  );
}
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUserOrThrow();
    const { id: eventId } = await params;
    const { searchParams } = new URL(request.url);
    const sendUpdates = (searchParams.get("sendUpdates") as
      | "all"
      | "externalOnly"
      | "none") || "externalOnly";

    const tenant = corsair.withTenant(user.id);

    // Delete via Corsair (Google Calendar automatically sends cancellation emails to attendees)
    await tenant.googlecalendar.api.events.delete({
      calendarId: "primary",
      id: eventId,
      sendUpdates,
    });

    return NextResponse.json({
      success: true,
      data: { success: true },
      error: null,
    });
  } catch (error) {
    console.error("Event deletion failed:", error);
    const message = error instanceof Error ? error.message : "Failed to delete event";
    return NextResponse.json(
      { success: false, data: null, error: message },
      { status: 500 }
    );
  }
}
