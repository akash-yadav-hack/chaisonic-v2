import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateEventInput, CalendarPreferences } from "@/types";
import { generateEventSummary } from "@/server/actions/calendar";
import { analyzeCalendarHealth, type CalendarInsights } from "@/server/actions/calendar-insights";
import { calendarClient } from "../clients";

export const calendarKeys = {
  events: (startDate: string, endDate: string, searchQuery?: string) =>
    ["calendar", "events", startDate, endDate, searchQuery] as const,
  allEvents: ["calendar", "events"] as const,
  preferences: ["calendar", "preferences"] as const,
  insights: ["calendar", "insights"] as const,
};

export const useCalendarEvents = (startDate: string, endDate: string, searchQuery?: string) => {
  const { data: apiData, ...rest } = useQuery({
    queryKey: calendarKeys.events(startDate, endDate, searchQuery),
    queryFn: async () => await calendarClient.getEvents(startDate, endDate, searchQuery),
    retry: 1,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  return {
    data: apiData?.data?.events ?? [],
    pagination: apiData?.data?.pagination,
    ...rest,
  };
};

export const useCalendarPreferences = () =>
  useQuery({
    queryKey: calendarKeys.preferences,
    queryFn: async () => await calendarClient.getPreferences(),
    retry: 1,
    staleTime: 10 * 60 * 1000,
    select: (apiData) => apiData.data,
  });

export const useCreateEventMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateEventInput) =>
      await calendarClient.createEvent(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: calendarKeys.allEvents });
    },
  });
};

export const useUpdateEventMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      eventId,
      payload,
    }: {
      eventId: string;
      payload: Partial<CreateEventInput>;
    }) => await calendarClient.updateEvent(eventId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: calendarKeys.allEvents });
    },
  });
};

export const useDeleteEventMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (eventId: string) => {
      await calendarClient.deleteEvent(eventId);
      return eventId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: calendarKeys.allEvents });
    },
  });
};

export const useUpdatePreferencesMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<CalendarPreferences>) =>
      await calendarClient.updatePreferences(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: calendarKeys.preferences });
    },
  });
};

export const useGenerateEventSummaryMutation = () => {
  return useMutation({
    mutationFn: async ({
      title,
      description,
      attendees,
    }: {
      title: string;
      description?: string;
      attendees?: any[];
    }) => {
      const summary = await generateEventSummary(title, description, attendees);
      return { success: true, data: summary, error: null };
    },
  });
};

export const useCalendarInsights = () => {
  return useQuery({
    queryKey: calendarKeys.insights,
    queryFn: async () => {
      const insights = await analyzeCalendarHealth();
      return insights;
    },
    staleTime: 60 * 60 * 1000, // 1 hour
    gcTime: 24 * 60 * 60 * 1000, // 24 hours
  });
};
