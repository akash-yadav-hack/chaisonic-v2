"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import { Calendar } from "lucide-react";

interface CalendarOption {
  id: string;
  name: string;
  color?: string;
}

interface CalendarSelectorProps {
  calendars: CalendarOption[];
  selectedCalendarIds: string[];
  onSelectCalendar: (id: string) => void;
  onDeselectCalendar: (id: string) => void;
}

export function CalendarSelector({
  calendars,
  selectedCalendarIds,
  onSelectCalendar,
  onDeselectCalendar,
}: CalendarSelectorProps) {
  const selectedCount = selectedCalendarIds.length;

  const handleToggleCalendar = (id: string) => {
    if (selectedCalendarIds.includes(id)) {
      onDeselectCalendar(id);
    } else {
      onSelectCalendar(id);
    }
  };

  return (
    <DropdownMenu>
      <Button
        variant="outline"
        size="sm"
        className="transition-all duration-200"
      >
        <Calendar className="h-4 w-4 mr-2" />
        Calendars ({selectedCount})
      </Button>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Select Calendars</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {calendars.length === 0 ? (
          <div className="px-2 py-2 text-sm text-muted-foreground">
            No calendars available
          </div>
        ) : (
          calendars.map((calendar) => (
            <DropdownMenuCheckboxItem
              key={calendar.id}
              checked={selectedCalendarIds.includes(calendar.id)}
              onCheckedChange={() => handleToggleCalendar(calendar.id)}
              className="flex items-center gap-2"
            >
              {calendar.color && (
                <div
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: calendar.color }}
                />
              )}
              <span>{calendar.name}</span>
            </DropdownMenuCheckboxItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            calendars.forEach((cal) => {
              if (!selectedCalendarIds.includes(cal.id)) {
                onSelectCalendar(cal.id);
              }
            });
          }}
          className="text-xs cursor-pointer"
        >
          Select All
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            selectedCalendarIds.forEach((id) => onDeselectCalendar(id));
          }}
          className="text-xs cursor-pointer"
        >
          Deselect All
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
