export type EventStatus = "confirmed" | "tentative" | "cancelled";
export type Transparency = "opaque" | "transparent";
export type RSVPStatus = "needsAction" | "declined" | "tentative" | "accepted";
export type DefaultView = "day" | "week" | "month";
export type ColorTag = "red" | "blue" | "green" | "purple" | "yellow" | "pink" | "orange";

export interface EventDateTime {
  date?: string;
  dateTime?: string;
  timeZone?: string;
}

export interface Attendee {
  id?: string;
  email: string;
  displayName?: string;
  organizer?: boolean;
  self?: boolean;
  optional?: boolean;
  responseStatus?: RSVPStatus;
  comment?: string;
}

export interface EventReminder {
  method?: "email" | "popup";
  minutes?: number;
}

export interface ConferenceData {
  entryPoints?: Array<{
    entryPointType: string;
    uri: string;
    label?: string;
  }>;
  conferenceSolution?: {
    key: {
      type: string;
    };
    name?: string;
  };
  conferenceId?: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: EventDateTime;
  end: EventDateTime;
  status: EventStatus;
  transparency: Transparency;
  organizer: {
    email: string;
    displayName?: string;
  };
  attendees?: Attendee[];
  created: string;
  updated: string;
  htmlLink: string;
  reminders?: {
    useDefault: boolean;
    overrides?: EventReminder[];
  };
  colorId?: string;
  recurring?: boolean;
  recurringEventId?: string;
  conferenceData?: ConferenceData;
  colorTag?: ColorTag;
}

export interface CreateEventInput {
  summary: string;
  description?: string;
  location?: string;
  start: EventDateTime;
  end: EventDateTime;
  attendees?: Attendee[];
  transparency?: Transparency;
  reminders?: EventReminder[];
  sendUpdates?: "all" | "externalOnly" | "none";
  sendEmails?: boolean;
  conferenceDataVersion?: number;
  colorTag?: ColorTag;
  colorId?: string;
}

export interface CalendarInvitation {
  id: string;
  eventId: string;
  inviteeEmail: string;
  inviteeName?: string;
  rsvpStatus: RSVPStatus;
  responseComment?: string;
  responseTime?: string;
  invitedAt: string;
}

export interface CalendarPreferences {
  id: string;
  userId: string;
  defaultView: DefaultView;
  weekStartDay: "sunday" | "monday";
  timeZone: string;
  eventReminderMinutes: number;
  enableNotifications: boolean;
  showWeekends: boolean;
  workingHoursStart: string;
  workingHoursEnd: string;
}
