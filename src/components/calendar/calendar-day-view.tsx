"use client";

import { format, addDays, subDays, isSameDay } from "date-fns";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { GoogleCalendarEvent } from "@/types";

interface CalendarDayViewProps {
  currentDate: Date;
  events: GoogleCalendarEvent[];
  onPrevDay: () => void;
  onNextDay: () => void;
}

export function CalendarDayView({
  currentDate,
  events,
  onPrevDay,
  onNextDay,
}: CalendarDayViewProps) {
  const getEventsForDay = (day: Date) =>
    events.filter((event) => {
      const eventDate = event.start?.dateTime
        ? new Date(event.start.dateTime)
        : event.start?.date
          ? new Date(event.start.date)
          : null;
      return eventDate && isSameDay(eventDate, day);
    });

  const dayEvents = getEventsForDay(currentDate);
  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-6 py-4">
        <h2 className="text-lg font-semibold text-foreground">
          {format(currentDate, "EEEE, MMMM d, yyyy")}
        </h2>
        <div className="flex gap-2">
          <Button
            onClick={onPrevDay}
            variant="ghost"
            size="sm"
            className="transition-all duration-200 hover:scale-105"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button
            onClick={onNextDay}
            variant="ghost"
            size="sm"
            className="transition-all duration-200 hover:scale-105"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Day View */}
      <div className="flex-1 overflow-auto">
        <div className="grid grid-cols-12 gap-px">
          {/* Time Column */}
          <div className="col-span-2 border-r border-border bg-muted/50">
            {hours.map((hour) => (
              <div
                key={hour}
                className="border-b border-border px-4 py-8 text-right text-sm font-medium text-muted-foreground"
              >
                {format(new Date().setHours(hour, 0, 0), "h a")}
              </div>
            ))}
          </div>

          {/* Event Column */}
          <div className="col-span-10 border-r border-border">
            {hours.map((hour) => (
              <div
                key={hour}
                className="border-b border-border px-4 py-8 min-h-32 hover:bg-muted/30 transition-colors"
              >
                {dayEvents
                  .filter((event) => {
                    if (!event.start?.dateTime) return false;
                    const eventHour = new Date(event.start.dateTime).getHours();
                    return eventHour === hour;
                  })
                  .map((event) => (
                    <div
                      key={event.id}
                      className="mb-2 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm"
                    >
                      <div className="font-semibold text-foreground">
                        {event.summary}
                      </div>
                      {event.start?.dateTime && event.end?.dateTime && (
                        <div className="text-xs text-muted-foreground mt-1">
                          {format(new Date(event.start.dateTime), "h:mm a")} -{" "}
                          {format(new Date(event.end.dateTime), "h:mm a")}
                        </div>
                      )}
                      {event.location && (
                        <div className="text-xs text-muted-foreground mt-1">
                          📍 {event.location}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
