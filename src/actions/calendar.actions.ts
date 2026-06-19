"use server";

import { corsair } from "@/lib/corsair/client";

// Inline tenant context factory
const getClient = (userId: string) => corsair.withTenant(userId);

// Calendar Operations
export async function getCalendarAvailabilityAction(
  userId: string,
  input: {
    timeMin: string;
    timeMax: string;
    timeZone?: string;
    groupExpansionMax?: number;
    calendarExpansionMax?: number;
    items?: any[];
  }
) {
  try {
    const client = getClient(userId);
    const result = await client.googlecalendar.api.calendar.getAvailability({
      timeMin: input.timeMin,
      timeMax: input.timeMax,
      timeZone: input.timeZone,
      groupExpansionMax: input.groupExpansionMax,
      calendarExpansionMax: input.calendarExpansionMax,
      items: input.items,
    });
    return { success: true, data: result };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to get calendar availability",
    };
  }
}

// Event Operations
export async function listEventsAction(
  userId: string,
  input: {
    calendarId?: string;
    timeMin?: string;
    timeMax?: string;
    timeZone?: string;
    updatedMin?: string;
    singleEvents?: boolean;
    maxResults?: number;
    pageToken?: string;
    q?: string;
    orderBy?: "startTime" | "updated";
    iCalUID?: string;
    showDeleted?: boolean;
    showHiddenInvitations?: boolean;
  }
) {
  try {
    const client = getClient(userId);
    const result = await client.googlecalendar.api.events.getMany({
      calendarId: input.calendarId || "primary",
      timeMin: input.timeMin,
      timeMax: input.timeMax,
      timeZone: input.timeZone,
      updatedMin: input.updatedMin,
      singleEvents: input.singleEvents,
      maxResults: input.maxResults || 10,
      pageToken: input.pageToken,
      q: input.q,
      orderBy: input.orderBy,
      iCalUID: input.iCalUID,
      showDeleted: input.showDeleted,
      showHiddenInvitations: input.showHiddenInvitations,
    });
    return { success: true, data: result };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to list events",
    };
  }
}

export async function getEventAction(
  userId: string,
  input: {
    calendarId?: string;
    eventId: string;
    timeZone?: string;
    maxAttendees?: number;
  }
) {
  try {
    const client = getClient(userId);
    const result = await client.googlecalendar.api.events.get({
      calendarId: input.calendarId || "primary",
      id: input.eventId,
      timeZone: input.timeZone,
      maxAttendees: input.maxAttendees,
    });
    return { success: true, data: result };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to get event",
    };
  }
}

export async function createEventAction(
  userId: string,
  input: {
    calendarId?: string;
    summary: string;
    description?: string;
    location?: string;
    start: { dateTime?: string; date?: string; timeZone?: string };
    end: { dateTime?: string; date?: string; timeZone?: string };
    attendees?: Array<{ email: string; displayName?: string; optional?: boolean }>;
    reminders?: { useDefault?: boolean; overrides?: Array<{ method?: "email" | "popup"; minutes?: number }> };
    visibility?: "default" | "public" | "private" | "confidential";
    transparency?: "opaque" | "transparent";
    colorId?: string;
    sendUpdates?: "all" | "externalOnly" | "none";
    sendNotifications?: boolean;
    conferenceDataVersion?: number;
    maxAttendees?: number;
    supportsAttachments?: boolean;
  }
) {
  try {
    const client = getClient(userId);
    const result = await client.googlecalendar.api.events.create({
      calendarId: input.calendarId || "primary",
      event: {
        summary: input.summary,
        description: input.description,
        location: input.location,
        start: input.start,
        end: input.end,
        attendees: input.attendees,
        reminders: input.reminders,
        visibility: input.visibility,
        transparency: input.transparency,
        colorId: input.colorId,
      },
      sendUpdates: input.sendUpdates,
      sendNotifications: input.sendNotifications,
      conferenceDataVersion: input.conferenceDataVersion,
      maxAttendees: input.maxAttendees,
      supportsAttachments: input.supportsAttachments,
    });
    return { success: true, data: result };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create event",
    };
  }
}

export async function updateEventAction(
  userId: string,
  input: {
    calendarId?: string;
    eventId: string;
    summary?: string;
    description?: string;
    location?: string;
    start?: { dateTime?: string; date?: string; timeZone?: string };
    end?: { dateTime?: string; date?: string; timeZone?: string };
    attendees?: Array<{ email: string; displayName?: string; optional?: boolean }>;
    reminders?: { useDefault?: boolean; overrides?: Array<{ method?: "email" | "popup"; minutes?: number }> };
    visibility?: "default" | "public" | "private" | "confidential";
    transparency?: "opaque" | "transparent";
    colorId?: string;
    sendUpdates?: "all" | "externalOnly" | "none";
    sendNotifications?: boolean;
    conferenceDataVersion?: number;
    maxAttendees?: number;
    supportsAttachments?: boolean;
  }
) {
  try {
    const client = getClient(userId);
    // 🚀 FIXED: 'id' must be provided at the root level of the arguments object payload
    const result = await client.googlecalendar.api.events.update({
      calendarId: input.calendarId || "primary",
      id: input.eventId,
      event: {
        summary: input.summary,
        description: input.description,
        location: input.location,
        start: input.start,
        end: input.end,
        attendees: input.attendees,
        reminders: input.reminders,
        visibility: input.visibility,
        transparency: input.transparency,
        colorId: input.colorId,
      },
      sendUpdates: input.sendUpdates,
      sendNotifications: input.sendNotifications,
      conferenceDataVersion: input.conferenceDataVersion,
      maxAttendees: input.maxAttendees,
      supportsAttachments: input.supportsAttachments,
    });
    return { success: true, data: result };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update event",
    };
  }
}

export async function deleteEventAction(
  userId: string,
  input: {
    calendarId?: string;
    eventId: string;
    sendUpdates?: "all" | "externalOnly" | "none";
    sendNotifications?: boolean;
  }
) {
  try {
    const client = getClient(userId);
    await client.googlecalendar.api.events.delete({
      calendarId: input.calendarId || "primary",
      id: input.eventId,
      sendUpdates: input.sendUpdates,
      sendNotifications: input.sendNotifications,
    });
    return { success: true, message: "Event deleted successfully" };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete event",
    };
  }
}