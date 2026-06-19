"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CalendarDays,
  Clock,
  MapPin,
  User,
  Trash2,
  Edit3,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Loader2,
  Users2,
  Info
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDeleteEventMutation } from "@/tanstack/queries/calendar.query";
import { COLOR_PALETTE } from "@/lib/color-palette";
import { EventSummary } from "./event-summary";
import type { GoogleCalendarEvent } from "@/types";

interface EventDetailsProps {
  date: Date;
  events: GoogleCalendarEvent[];
  onEditEvent?: (event: GoogleCalendarEvent) => void;
}

export function EventDetails({ date, events, onEditEvent }: EventDetailsProps) {
  const [selectedTabMap, setSelectedTabMap] = useState<Record<string, string>>({});
  const { mutate: deleteEventMutation, isPending } = useDeleteEventMutation();
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; eventId: string | null }>({
    open: false,
    eventId: null,
  });

  const dateStr = format(date, "EEEE, MMMM d");
  const yearStr = format(date, "yyyy");

  const handleDeleteClick = (eventId: string) => {
    setDeleteConfirm({ open: true, eventId });
  };

  const handleConfirmDelete = () => {
    if (!deleteConfirm.eventId) return;
    deleteEventMutation(deleteConfirm.eventId, {
      onSuccess: () => {
        setDeleteConfirm({ open: false, eventId: null });
      },
      onError: (error) => {
        console.error("Delete operation failed:", error);
      },
    });
  };

  const handleTabChange = (eventId: string, value: string) => {
    setSelectedTabMap(prev => ({ ...prev, [eventId]: value }));
  };

  return (
    <div className="flex h-full flex-col border-l border-border bg-background/50 backdrop-blur-md">
      {/* Premium Header Panel */}
      <div className="flex items-center justify-between border-b border-border px-6 py-5 bg-card/30">
        <div className="space-y-0.5">
          <h3 className="font-semibold text-foreground tracking-tight text-base flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary shrink-0" />
            {dateStr}
          </h3>
          <p className="text-xs text-muted-foreground font-medium">
            Timeline Year {yearStr} • {events.length} schedule block{events.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* Main Container Flow Area */}
      <div className="flex-1 overflow-y-auto p-6">
        {events.length === 0 ? (
          <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center p-4">
            <div className="bg-muted/40 p-3 rounded-full border border-border mb-3">
              <CalendarDays className="h-5 w-5 text-muted-foreground/60" />
            </div>
            <p className="text-sm font-medium text-muted-foreground/80">No active events planned</p>
            <p className="text-xs text-muted-foreground/40 mt-1">Your timeline remains clear for deep focus blocks.</p>
          </div>
        ) : (
          /* Premium Chronological Timeline Component Graph Layout */
          <div className="relative border-l border-border pl-6 ml-2 space-y-8 py-2">
            {events.map((event) => {
              const currentTab = selectedTabMap[event.id] || "details";
              const hasAttendees = event.attendees && event.attendees.length > 0;

              return (
                <div key={event.id} className="relative group">
                  {/* Timeline Point Anchor Node */}
                  <div className="absolute -left-[31px] top-1 h-3 w-3 rounded-full bg-background border-2 border-primary shadow-sm z-10" />

                  {/* Master Outer Content Canvas Box */}
                  <div className="border border-border bg-card rounded-xl shadow-xs overflow-hidden transition-all duration-200 hover:border-border/80">

                    {/* Event Banner Title Context Top Area */}
                    <div className="p-4 border-b border-border bg-muted/20 flex items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-medium text-foreground text-sm tracking-tight truncate leading-none">
                            {event.summary}
                          </h4>
                          {event.colorTag && COLOR_PALETTE[event.colorTag] && (
                            <Badge
                              variant="outline"
                              className={`text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0 border ${COLOR_PALETTE[event.colorTag].bg} ${COLOR_PALETTE[event.colorTag].text} border-transparent`}
                            >
                              {COLOR_PALETTE[event.colorTag].label}
                            </Badge>
                          )}
                        </div>
                        {event.start?.dateTime && (
                          <p className="text-xs text-primary font-medium flex items-center gap-1">
                            <Clock className="h-3 w-3 shrink-0" />
                            {format(parseISO(event.start.dateTime), "h:mm a")}
                            {event.end?.dateTime && ` - ${format(parseISO(event.end.dateTime), "h:mm a")}`}
                          </p>
                        )}
                      </div>

                      {/* Explicit Administrative Action Controls Layout Grid */}
                      <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity shrink-0">
                        {onEditEvent && (
                          <Button
                            onClick={() => onEditEvent(event)}
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted"
                            aria-label="Edit item entry"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          onClick={() => handleDeleteClick(event.id)}
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive rounded-md hover:bg-destructive/10"
                          aria-label="Remove item record"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Interactive Tab Layers Layout Box Block */}
                    <div className="p-4">
                      <Tabs value={currentTab} onValueChange={(val) => handleTabChange(event.id, val)} className="w-full">
                        <TabsList className="grid w-full grid-cols-3 h-7 bg-muted/50 p-0.5 rounded-md mb-3.5">
                          <TabsTrigger value="details" className="text-[11px] font-medium py-1 rounded-sm flex items-center gap-1">
                            <Info className="h-3 w-3" /> Overview
                          </TabsTrigger>
                          <TabsTrigger value="attendees" disabled={!hasAttendees} className="text-[11px] font-medium py-1 rounded-sm flex items-center gap-1">
                            <Users2 className="h-3 w-3" /> People {hasAttendees ? `(${event.attendees?.length})` : ""}
                          </TabsTrigger>
                          <TabsTrigger value="summary" className="text-[11px] font-medium py-1 rounded-sm">
                            AI Summary
                          </TabsTrigger>
                        </TabsList>

                        {/* Overview Content Tray */}
                        <TabsContent value="details" className="space-y-3 outline-none mt-0">
                          {event.description && (
                            <p className="text-xs text-muted-foreground leading-relaxed border-l-2 border-muted pl-2.5 italic">
                              {event.description}
                            </p>
                          )}

                          <div className="space-y-2 text-xs">
                            {event.location && (
                              <div className="flex items-center gap-2.5 text-foreground/80 py-0.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
                                <span className="truncate">{event.location}</span>
                              </div>
                            )}

                            {event.organizer && (
                              <div className="flex items-center gap-2.5 text-foreground/80 py-0.5">
                                <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
                                <span className="truncate font-medium">
                                  Owner: {event.organizer.displayName || event.organizer.email}
                                </span>
                              </div>
                            )}
                          </div>
                        </TabsContent>

                        {/* People Content Tray */}
                        <TabsContent value="attendees" className="outline-none mt-0 max-h-48 overflow-y-auto space-y-1.5">
                          {event.attendees?.map((attendee) => (
                            <div
                              key={attendee.email}
                              className="flex items-center justify-between text-xs py-1 px-1.5 rounded-md hover:bg-muted/30 transition-colors"
                            >
                              <span className="text-foreground/80 font-medium truncate pr-3">
                                {attendee.displayName || attendee.email}
                              </span>

                              <div className="shrink-0">
                                {attendee.responseStatus === "accepted" && (
                                  <Badge variant="outline" className="text-[10px] font-medium bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 border-emerald-500/15 px-1.5 py-0 rounded-md">
                                    <CheckCircle2 className="h-2.5 w-2.5 mr-1 shrink-0" /> Accepted
                                  </Badge>
                                )}
                                {attendee.responseStatus === "declined" && (
                                  <Badge variant="outline" className="text-[10px] font-medium bg-destructive/5 text-destructive border-destructive/15 px-1.5 py-0 rounded-md">
                                    <XCircle className="h-2.5 w-2.5 mr-1 shrink-0" /> Declined
                                  </Badge>
                                )}
                                {attendee.responseStatus === "tentative" && (
                                  <Badge variant="outline" className="text-[10px] font-medium bg-amber-500/5 text-amber-600 dark:text-amber-400 border-amber-500/15 px-1.5 py-0 rounded-md">
                                    <HelpCircle className="h-2.5 w-2.5 mr-1 shrink-0" /> Maybe
                                  </Badge>
                                )}
                                {!attendee.responseStatus && (
                                  <Badge variant="outline" className="text-[10px] font-medium bg-muted text-muted-foreground border-border px-1.5 py-0 rounded-md">
                                    Pending
                                  </Badge>
                                )}
                              </div>
                            </div>
                          ))}
                        </TabsContent>

                        {/* AI Copilot Intelligence Summaries Canvas Tab Drawer */}
                        <TabsContent value="summary" className="outline-none mt-0">
                          <EventSummary event={event} />
                        </TabsContent>
                      </Tabs>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Confirmation Alert Primitive Modal Window */}
      <AlertDialog open={deleteConfirm.open} onOpenChange={(open) => !open && setDeleteConfirm({ open: false, eventId: null })}>
        <AlertDialogContent className="border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold text-foreground">Remove Schedule Block</AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground leading-normal">
              Confirm block destruction? This removes the entry permanently from pipelines and fires structural update alerts out to all connected calendar profiles.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-2 justify-end pt-3">
            <AlertDialogCancel disabled={isPending} className="h-9 text-xs font-medium rounded-lg">Abort</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isPending}
              className="h-9 text-xs font-medium bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-lg"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  Processing...
                </>
              ) : (
                "Confirm Removal"
              )}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}