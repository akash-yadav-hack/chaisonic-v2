"use client";

import { useMemo, useState } from "react";
import { startOfMonth, endOfMonth, addMonths, subMonths, addDays, subDays, addWeeks, subWeeks } from "date-fns";
import { useCalendarEvents, useDeleteEventMutation } from "@/tanstack/queries/calendar.query";
import { Button } from "@/components/ui/button";
import { Plus, Settings } from "lucide-react";
import { CalendarGrid } from "./calendar-grid";
import { CalendarWeekView } from "./calendar-week-view";
import { CalendarDayView } from "./calendar-day-view";
import { EventDetails } from "./event-details";
import { CreateEventModal } from "./create-event-modal";
import { EditEventModal } from "./edit-event-modal";
import { PreferencesModal } from "./preferences-modal";
import { CalendarSearch } from "./calendar-search";
import { CalendarSelector } from "./calendar-selector";
import { CalendarInsightsWidget } from "./calendar-insights";
import type { GoogleCalendarEvent } from "@/types";

type ViewType = "month" | "week" | "day";

export function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [view, setView] = useState<ViewType>("month");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [preferencesModalOpen, setPreferencesModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<GoogleCalendarEvent | undefined>();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCalendarIds, setSelectedCalendarIds] = useState<string[]>(["primary"]);

  const availableCalendars = [
    { id: "primary", name: "Primary Calendar", color: "#1f2937" },
    // TODO: Fetch additional calendars from Google Calendar API
  ];

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const startDate = monthStart.toISOString().split("T")[0];
  const endDate = monthEnd.toISOString().split("T")[0];

  // Pass search to the API
  const { data: filteredEvents, isLoading, error } = useCalendarEvents(
    startDate,
    endDate,
    searchQuery || undefined
  );

  const selectedDateEvents = useMemo(
    () =>
      filteredEvents.filter((event) => {
        const eventDate = event.start?.dateTime
          ? new Date(event.start.dateTime)
          : event.start?.date
            ? new Date(event.start.date)
            : null;
        return eventDate && eventDate.toDateString() === selectedDate.toDateString();
      }),
    [filteredEvents, selectedDate]
  );

  const handleEditEvent = (event: GoogleCalendarEvent) => {
    setEditingEvent(event);
    setEditModalOpen(true);
  };

  const handleNavigate = (direction: "prev" | "next") => {
    if (view === "month") {
      setCurrentDate(direction === "prev" ? subMonths(currentDate, 1) : addMonths(currentDate, 1));
    } else if (view === "week") {
      setCurrentDate(direction === "prev" ? subWeeks(currentDate, 1) : addWeeks(currentDate, 1));
    } else {
      setCurrentDate(direction === "prev" ? subDays(currentDate, 1) : addDays(currentDate, 1));
    }
  };

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="rounded-lg border border-border bg-card p-8 shadow-lg backdrop-blur-sm bg-background/80">
          <p className="text-sm text-destructive">
            Error loading calendar: {error instanceof Error ? error.message : "Unknown error"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Top Bar */}
      <div className="border-b border-border bg-card/50 backdrop-blur-sm px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Calendar</h1>
        <div className="flex items-center gap-3">
          {/* Calendar Selector */}
          <CalendarSelector
            calendars={availableCalendars}
            selectedCalendarIds={selectedCalendarIds}
            onSelectCalendar={(id) =>
              setSelectedCalendarIds([...selectedCalendarIds, id])
            }
            onDeselectCalendar={(id) =>
              setSelectedCalendarIds(selectedCalendarIds.filter((cid) => cid !== id))
            }
          />

          {/* View Switcher */}
          <div className="flex gap-1 bg-muted rounded-md p-1">
            {(["month", "week", "day"] as const).map((v) => (
              <Button
                key={v}
                onClick={() => setView(v)}
                variant={view === v ? "default" : "ghost"}
                size="sm"
                className="capitalize transition-all duration-200"
              >
                {v}
              </Button>
            ))}
          </div>
          <Button
            onClick={() => setPreferencesModalOpen(true)}
            variant="ghost"
            size="sm"
            className="transition-all duration-200"
            aria-label="Preferences"
          >
            <Settings className="h-4 w-4" />
          </Button>
          <Button
            onClick={() => setCreateModalOpen(true)}
            className="transition-all duration-200 hover:scale-105"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Event
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <CalendarSearch
        onSearch={setSearchQuery}
        searchQuery={searchQuery}
      />

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Calendar View - 60% */}
        <div className="w-3/5 min-w-0 flex-1 overflow-auto border-r border-border">
          {isLoading ? (
            <div className="flex h-full items-center justify-center">
              <p className="text-muted-foreground">Loading calendar...</p>
            </div>
          ) : view === "month" ? (
            <CalendarGrid
              currentDate={currentDate}
              onDateSelect={setSelectedDate}
              events={filteredEvents}
              selectedDate={selectedDate}
              onPrevMonth={() => handleNavigate("prev")}
              onNextMonth={() => handleNavigate("next")}
            />
          ) : view === "week" ? (
            <CalendarWeekView
              currentDate={currentDate}
              events={filteredEvents}
              selectedDate={selectedDate}
              onDateSelect={setSelectedDate}
              onPrevWeek={() => handleNavigate("prev")}
              onNextWeek={() => handleNavigate("next")}
            />
          ) : (
            <CalendarDayView
              currentDate={currentDate}
              events={filteredEvents}
              onPrevDay={() => handleNavigate("prev")}
              onNextDay={() => handleNavigate("next")}
            />
          )}
        </div>

        {/* Right Sidebar - Event Details & Insights */}
        <div className="w-2/5 min-w-0 flex flex-col overflow-auto">
          {/* Insights Section */}
          <div className="border-b border-border p-4 overflow-auto max-h-1/2">
            <h3 className="text-sm font-semibold mb-3">Calendar Health</h3>
            <CalendarInsightsWidget />
          </div>

          {/* Event Details */}
          <div className="flex-1 overflow-auto">
            <EventDetails
              date={selectedDate}
              events={selectedDateEvents}
              onEditEvent={handleEditEvent}
            />
          </div>
        </div>
      </div>

      <CreateEventModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        selectedDate={selectedDate}
      />

      <EditEventModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        event={editingEvent}
      />

      <PreferencesModal
        open={preferencesModalOpen}
        onOpenChange={setPreferencesModalOpen}
      />
    </div>
  );
}
