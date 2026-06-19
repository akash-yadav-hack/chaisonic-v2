"use client";

import { eachDayOfInterval, startOfWeek, endOfWeek, format, isSameDay } from "date-fns";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { GoogleCalendarEvent } from "@/types";

interface CalendarWeekViewProps {
  currentDate: Date;
  events: GoogleCalendarEvent[];
  selectedDate?: Date;
  onDateSelect: (date: Date) => void;
  onPrevWeek: () => void;
  onNextWeek: () => void;
}

export function CalendarWeekView({
  currentDate,
  events,
  selectedDate,
  onDateSelect,
  onPrevWeek,
  onNextWeek,
}: CalendarWeekViewProps) {
  const weekStart = startOfWeek(currentDate);
  const weekEnd = endOfWeek(currentDate);
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const getEventsForDay = (day: Date) =>
    events.filter((event) => {
      const eventDate = event.start?.dateTime
        ? new Date(event.start.dateTime)
        : event.start?.date
          ? new Date(event.start.date)
          : null;
      return eventDate && isSameDay(eventDate, day);
    });

  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-6 py-4">
        <h2 className="text-lg font-semibold text-foreground">
          {format(weekStart, "MMM d")} - {format(weekEnd, "MMM d, yyyy")}
        </h2>
        <div className="flex gap-2">
          <Button
            onClick={onPrevWeek}
            variant="ghost"
            size="sm"
            className="transition-all duration-200 hover:scale-105"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button
            onClick={onNextWeek}
            variant="ghost"
            size="sm"
            className="transition-all duration-200 hover:scale-105"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Week Grid */}
      <div className="flex-1 overflow-auto">
        {/* Day Headers */}
        <div className="sticky top-0 z-10 grid grid-cols-8 gap-px border-b border-border bg-card">
          <div className="col-span-1 border-r border-border px-4 py-2 bg-muted/50" />
          {days.map((day) => {
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            return (
              <button
                key={day.toString()}
                onClick={() => onDateSelect(day)}
                className={`col-span-1 border-r border-border px-4 py-2 text-center transition-all duration-200 ${
                  isSelected ? "bg-primary/20" : "bg-card hover:bg-card/80"
                }`}
              >
                <div className="text-xs font-semibold text-muted-foreground">
                  {format(day, "EEE")}
                </div>
                <div className={`text-lg font-bold ${isSelected ? "text-primary" : "text-foreground"}`}>
                  {format(day, "d")}
                </div>
              </button>
            );
          })}
        </div>

        {/* Time Slots */}
        <div className="grid grid-cols-8 gap-px">
          {/* Time Column */}
          <div className="col-span-1 border-r border-border bg-muted/50">
            {hours.map((hour) => (
              <div
                key={hour}
                className="border-b border-border px-2 py-8 text-right text-xs text-muted-foreground"
              >
                {format(new Date().setHours(hour, 0, 0), "h a")}
              </div>
            ))}
          </div>

          {/* Day Columns */}
          {days.map((day) => {
            const dayEvents = getEventsForDay(day);
            return (
              <div key={day.toString()} className="col-span-1 border-r border-border">
                {hours.map((hour) => (
                  <div
                    key={`${day}-${hour}`}
                    className="border-b border-border px-2 py-8 min-h-32 hover:bg-muted/30 transition-colors"
                  >
                    {dayEvents.map((event) => (
                      <div
                        key={event.id}
                        className="mb-1 rounded px-2 py-1 text-xs font-medium bg-primary/20 text-primary truncate"
                        title={event.summary}
                      >
                        {event.summary}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
