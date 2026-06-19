"use client";

import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  format,
} from "date-fns";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { GoogleCalendarEvent } from "@/types";

interface CalendarGridProps {
  currentDate: Date;
  onDateSelect: (date: Date) => void;
  events: GoogleCalendarEvent[];
  selectedDate?: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

export function CalendarGrid({
  currentDate,
  onDateSelect,
  events,
  selectedDate,
  onPrevMonth,
  onNextMonth,
}: CalendarGridProps) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) =>
    days.slice(i * 7, i * 7 + 7)
  );

  const getEventsForDate = (date: Date) =>
    events.filter((event) => {
      const eventDate = event.start?.dateTime
        ? new Date(event.start.dateTime)
        : event.start?.date
          ? new Date(event.start.date)
          : null;
      return eventDate && isSameDay(eventDate, date);
    });

  // Cycle through versatile tailwind global variables for distinctive event categorization
  const getEventBadgeStyles = (index: number) => {
    const styles = [
      "bg-primary/10 text-primary dark:bg-primary/20",
      "bg-secondary text-secondary-foreground border border-border/50",
      "bg-accent text-accent-foreground border border-border/60",
    ];
    return styles[index % styles.length];
  };

  return (
    <div className="flex h-full flex-col bg-background border border-border rounded-xl overflow-hidden shadow-sm">
      {/* Header Controls */}
      <div className="flex items-center justify-between border-b border-border bg-card/30 px-6 py-4">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          {format(currentDate, "MMMM yyyy")}
        </h2>
        <div className="flex items-center gap-1">
          <Button
            onClick={onPrevMonth}
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-lg"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            onClick={onNextMonth}
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-lg"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Weekday Column Headers */}
      <div className="grid grid-cols-7 border-b border-border bg-muted/40">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div
            key={day}
            className="px-3 py-2.5 text-center text-xs font-semibold text-muted-foreground tracking-wide border-r border-border last:border-r-0"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Primary Calendar Grid */}
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-7 h-full">
          {weeks.map((week, weekIdx) => (
            <div key={weekIdx} className="contents">
              {week.map((day, dayIdx) => {
                const isCurrentMonth = isSameMonth(day, currentDate);
                const isSelected = selectedDate && isSameDay(day, selectedDate);
                const dayEvents = getEventsForDate(day);

                return (
                  <button
                    key={day.toString()}
                    type="button"
                    onClick={() => onDateSelect(day)}
                    className={`min-h-[110px] bg-card p-2.5 text-left flex flex-col justify-between transition-colors relative border-r border-b border-input/30 outline-none focus-visible:bg-accent ${isSelected
                      ? "bg-accent after:absolute after:inset-0 after:ring-2 after:ring-primary after:ring-inset"
                      : "hover:bg-muted"
                      } ${!isCurrentMonth ? "bg-muted text-muted-foreground/60" : ""}`}
                  >
                    {/* Day Number */}
                    <div
                      className={`text-xs font-medium ${isCurrentMonth ? "text-foreground" : "text-muted-foreground/60"
                        } ${isSelected ? "text-primary font-bold" : ""}`}
                    >
                      {format(day, "d")}
                    </div>

                    {/* Events list content stack */}
                    <div className="mt-2 space-y-1 w-full flex-1 overflow-hidden">
                      {dayEvents.slice(0, 2).map((event, idx) => (
                        <div
                          key={event.id}
                          className={`truncate rounded px-2 py-0.5 text-[11px] font-medium transition-all duration-150 ${getEventBadgeStyles(idx)}`}
                          title={event.summary}
                        >
                          {event.summary}
                        </div>
                      ))}

                      {dayEvents.length > 2 && (
                        <div className="text-[10px] font-semibold text-muted-foreground px-1 pt-0.5">
                          +{dayEvents.length - 2} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}