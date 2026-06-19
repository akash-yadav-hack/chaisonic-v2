"use client";

import { Calendar, Clock, MapPin, Users, Link as LinkIcon, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

interface Attendee {
  email: string;
  displayName?: string;
  responseStatus?: string;
  optional?: boolean;
}

interface EventPreviewCardProps {
  eventId: string;
  summary: string;
  description?: string;
  location?: string;
  startTime: string;
  endTime: string;
  attendees?: Attendee[];
  organizer?: string;
  status?: "confirmed" | "tentative" | "cancelled";
  visibility?: "default" | "public" | "private" | "confidential";
  transparency?: "opaque" | "transparent";
  htmlLink?: string;
}

export function EventPreviewCard({
  eventId,
  summary,
  description,
  location,
  startTime,
  endTime,
  attendees = [],
  organizer,
  status = "confirmed",
  visibility = "default",
  transparency = "opaque",
  htmlLink,
}: EventPreviewCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const formatDateTime = (dateTimeStr: string) => {
    try {
      const date = new Date(dateTimeStr);
      return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return dateTimeStr;
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const isAllDay = !startTime.includes("T") && !endTime.includes("T");

  const statusColor = {
    confirmed: "bg-green-500/20 text-green-700 border-green-200",
    tentative: "bg-yellow-500/20 text-yellow-700 border-yellow-200",
    cancelled: "bg-red-500/20 text-red-700 border-red-200",
  };

  const attendeeAccepted = attendees.filter((a) => a.responseStatus === "accepted").length;
  const attendeeDeclined = attendees.filter((a) => a.responseStatus === "declined").length;
  const attendeeTentative = attendees.filter((a) => a.responseStatus === "tentativelyAccepted")
    .length;

  return (
    <div className="w-full max-w-2xl mx-auto my-4 overflow-hidden rounded-lg border border-border bg-card shadow-sm hover:shadow-md transition-all duration-200">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-blue-25 dark:from-blue-950/30 dark:to-blue-900/20 p-4 border-b border-border">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            {/* Event Title */}
            <div className="flex items-center gap-2 mb-3">
              <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                <Calendar className="h-5 w-5 text-blue-600" />
              </div>
              <h3
                className={`text-lg font-bold text-foreground line-clamp-2 cursor-pointer hover:text-blue-600 transition-colors ${
                  status === "cancelled" ? "line-through text-muted-foreground" : ""
                }`}
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {summary}
              </h3>
            </div>

            {/* Date/Time */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground ml-12">
              <Clock className="h-4 w-4" />
              {isAllDay
                ? `${formatDate(startTime)} (All day)`
                : `${formatDateTime(startTime)} - ${formatDateTime(endTime)}`}
            </div>
          </div>

          {/* Status Badge */}
          <div className="flex flex-col items-end gap-2">
            <span
              className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium border ${
                statusColor[status as keyof typeof statusColor]
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
            {visibility === "private" && (
              <span className="text-xs text-muted-foreground">🔒 Private</span>
            )}
          </div>
        </div>
      </div>

      {/* Location */}
      {location && (
        <div className="px-4 py-3 border-b border-border/50 flex items-start gap-2 text-sm">
          <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
          <span className="text-foreground">{location}</span>
        </div>
      )}

      {/* Description/Snippet */}
      {description && !isExpanded && (
        <div className="px-4 py-3 border-b border-border/50">
          <p className="text-sm text-muted-foreground line-clamp-2 hover:line-clamp-none cursor-pointer">
            {description}
          </p>
        </div>
      )}

      {/* Expanded Description */}
      {isExpanded && description && (
        <div className="px-4 py-4 bg-background border-b border-border/50 max-h-64 overflow-y-auto">
          <div className="text-sm text-foreground whitespace-pre-wrap break-words">
            {description}
          </div>
        </div>
      )}

      {/* Attendees */}
      {attendees.length > 0 && (
        <div className="px-4 py-4 border-b border-border/50">
          <div className="flex items-center gap-2 mb-3">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold">
              Attendees ({attendees.length})
              {attendeeAccepted > 0 && (
                <span className="text-xs text-green-600 ml-2">
                  ✓ {attendeeAccepted} accepted
                </span>
              )}
              {attendeeDeclined > 0 && (
                <span className="text-xs text-red-600 ml-2">✗ {attendeeDeclined} declined</span>
              )}
              {attendeeTentative > 0 && (
                <span className="text-xs text-yellow-600 ml-2">
                  ? {attendeeTentative} tentative
                </span>
              )}
            </span>
          </div>
          <div className="space-y-2">
            {attendees.map((attendee, idx) => (
              <div
                key={idx}
                className={`text-sm p-2 rounded border ${
                  attendee.responseStatus === "accepted"
                    ? "bg-green-50 dark:bg-green-950/20 border-green-200"
                    : attendee.responseStatus === "declined"
                      ? "bg-red-50 dark:bg-red-950/20 border-red-200"
                      : attendee.responseStatus === "tentativelyAccepted"
                        ? "bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200"
                        : "bg-muted border-border"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-foreground">
                    {attendee.displayName || attendee.email}
                  </span>
                  {attendee.responseStatus && (
                    <span className="text-xs text-muted-foreground">
                      {attendee.responseStatus === "accepted"
                        ? "✓ Accepted"
                        : attendee.responseStatus === "declined"
                          ? "✗ Declined"
                          : attendee.responseStatus === "tentativelyAccepted"
                            ? "? Tentative"
                            : "No response"}
                    </span>
                  )}
                </div>
                {attendee.email !== attendee.displayName && (
                  <p className="text-xs text-muted-foreground">{attendee.email}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Organizer */}
      {organizer && (
        <div className="px-4 py-3 border-b border-border/50 text-sm">
          <span className="font-semibold">Organizer:</span> {organizer}
        </div>
      )}

      {/* Event ID */}
      {isExpanded && (
        <div className="px-4 py-3 bg-muted/20 border-b border-border/50 text-xs text-muted-foreground">
          <code className="bg-background px-2 py-1 rounded">{eventId}</code>
        </div>
      )}

      {/* Actions */}
      <div className="px-4 py-3 bg-muted/10 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="text-xs h-8"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? "Collapse" : "Expand"}
        </Button>

        {htmlLink && (
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-8 text-blue-600 hover:text-blue-700"
            asChild
          >
            <a href={htmlLink} target="_blank" rel="noopener noreferrer">
              <LinkIcon className="h-3.5 w-3.5 mr-1" />
              Open in Calendar
            </a>
          </Button>
        )}
      </div>

      {/* Expand hint */}
      {!isExpanded && (
        <div className="px-4 py-2 text-center text-xs text-muted-foreground/60 bg-background/50 hover:bg-background cursor-pointer">
          Click to expand full event details
        </div>
      )}
    </div>
  );
}
