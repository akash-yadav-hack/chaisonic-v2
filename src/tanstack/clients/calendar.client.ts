import type { ApiResponse, GoogleCalendarEvent, CreateEventInput, CalendarPreferences } from "@/types";
import { apiClient } from "../api";

export const calendarClient = {
  getEvents: async (startDate: string, endDate: string, searchQuery?: string) => {
    const params = new URLSearchParams({ startDate, endDate });
    if (searchQuery) params.append("search", searchQuery);
    const response = await apiClient.get<
      ApiResponse<{ events: GoogleCalendarEvent[]; pagination: { page: number; hasNextPage: boolean } }>
    >(`/calendar/events?${params.toString()}`);
    return response.data;
  },

  createEvent: async (payload: CreateEventInput) => {
    const response = await apiClient.post<ApiResponse<GoogleCalendarEvent>>(
      "/calendar/create",
      payload
    );
    return response.data;
  },

  updateEvent: async (eventId: string, payload: Partial<CreateEventInput>) => {
    const response = await apiClient.put<ApiResponse<GoogleCalendarEvent>>(
      `/calendar/events/${eventId}`,
      payload
    );
    return response.data;
  },

  deleteEvent: async (eventId: string) => {
    const response = await apiClient.delete<ApiResponse<{ success: boolean }>>(
      `/calendar/events/${eventId}`
    );
    return response.data;
  },

  getPreferences: async () => {
    const response = await apiClient.get<ApiResponse<CalendarPreferences>>(
      "/calendar/preferences"
    );
    return response.data;
  },

  updatePreferences: async (payload: Partial<CalendarPreferences>) => {
    const response = await apiClient.post<ApiResponse<CalendarPreferences>>(
      "/calendar/preferences",
      payload
    );
    return response.data;
  },
};
