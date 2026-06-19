"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useUpdateEventMutation, useCalendarPreferences } from "@/tanstack/queries/calendar.query";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { X } from "lucide-react";
import { ColorPicker } from "./color-picker";
import { COLOR_TO_GOOGLE_CALENDAR_ID } from "@/lib/color-palette";
import type { CreateEventInput, GoogleCalendarEvent, Attendee, ColorTag } from "@/types";

const editEventSchema = z.object({
  summary: z.string().min(1, "Event title is required").max(255),
  description: z.string().optional(),
  location: z.string().optional(),
  startDate: z.string().min(1, "Start date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endDate: z.string().min(1, "End date is required"),
  endTime: z.string().min(1, "End time is required"),
});

type EditEventFormData = z.infer<typeof editEventSchema>;

interface EditEventModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event?: GoogleCalendarEvent;
}

export function EditEventModal({
  open,
  onOpenChange,
  event,
}: EditEventModalProps) {
  const { mutate: updateEvent, isPending } = useUpdateEventMutation();
  const { data: preferences } = useCalendarPreferences();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attendees, setAttendees] = useState<Attendee[]>(event?.attendees || []);
  const [attendeeEmail, setAttendeeEmail] = useState("");
  const [sendEmails, setSendEmails] = useState(true);
  const [createMeet, setCreateMeet] = useState(!!event?.conferenceData);
  const [colorTag, setColorTag] = useState<ColorTag | undefined>(event?.colorTag);
  const userTimezone = preferences?.timeZone || "UTC";

  const getDateTimeValues = (eventField?: { dateTime?: string; date?: string }) => {
    if (!eventField) return { date: "", time: "09:00" };
    
    if (eventField.dateTime) {
      const dt = parseISO(eventField.dateTime);
      return {
        date: format(dt, "yyyy-MM-dd"),
        time: format(dt, "HH:mm"),
      };
    }
    
    if (eventField.date) {
      return {
        date: eventField.date,
        time: "09:00",
      };
    }
    
    return { date: "", time: "09:00" };
  };

  const form = useForm<EditEventFormData>({
    resolver: zodResolver(editEventSchema),
    defaultValues: {
      summary: "",
      description: "",
      location: "",
      startDate: "",
      startTime: "09:00",
      endDate: "",
      endTime: "10:00",
    },
  });

  useEffect(() => {
    if (event && open) {
      const startValues = getDateTimeValues(event.start);
      const endValues = getDateTimeValues(event.end);

      form.reset({
        summary: event.summary || "",
        description: event.description || "",
        location: event.location || "",
        startDate: startValues.date,
        startTime: startValues.time,
        endDate: endValues.date,
        endTime: endValues.time,
      });
      setAttendees(event.attendees || []);
    }
  }, [event?.id, open, form]);

  const addAttendee = () => {
    if (!attendeeEmail) {
      toast.error("Please enter an email");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendeeEmail)) {
      toast.error("Please enter a valid email");
      return;
    }

    if (attendees.some((a) => a.email === attendeeEmail)) {
      toast.error("Attendee already added");
      return;
    }

    setAttendees([...attendees, { email: attendeeEmail }]);
    setAttendeeEmail("");
  };

  const removeAttendee = (email: string) => {
    setAttendees(attendees.filter((a) => a.email !== email));
  };

  const onSubmit = async (data: EditEventFormData) => {
    if (!event?.id) return;

    setIsSubmitting(true);
    try {
      const payload: Partial<CreateEventInput> = {
        summary: data.summary,
        description: data.description || undefined,
        location: data.location || undefined,
        start: {
          dateTime: `${data.startDate}T${data.startTime}:00`,
          timeZone: userTimezone,
        },
        end: {
          dateTime: `${data.endDate}T${data.endTime}:00`,
          timeZone: userTimezone,
        },
        attendees: attendees.length > 0 ? attendees : undefined,
        sendEmails,
        colorTag,
        ...(colorTag && { colorId: COLOR_TO_GOOGLE_CALENDAR_ID[colorTag] }),
        ...(createMeet && !event.conferenceData && { conferenceDataVersion: 1 }),
      };

      updateEvent(
        { eventId: event.id, payload },
        {
          onSuccess: () => {
            toast.success("Event updated successfully");
            onOpenChange(false);
          },
          onError: (error) => {
            toast.error(
              error instanceof Error ? error.message : "Failed to update event"
            );
          },
        }
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Event</DialogTitle>
          <DialogDescription>
            Update event details
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="summary"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Event Title</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Event title"
                      {...field}
                      className="transition-all duration-200"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Event details..."
                      {...field}
                      className="transition-all duration-200"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Location"
                      {...field}
                      className="transition-all duration-200"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Color Picker */}
            <ColorPicker value={colorTag} onChange={setColorTag} />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="startTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="endTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Attendees Section */}
            <div className="border-t border-border pt-4">
              <FormLabel className="block mb-3">Attendees</FormLabel>
              <div className="flex gap-2 mb-3">
                <Input
                  placeholder="attendee@example.com"
                  value={attendeeEmail}
                  onChange={(e) => setAttendeeEmail(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addAttendee();
                    }
                  }}
                  className="transition-all duration-200"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={addAttendee}
                  className="transition-all duration-200"
                >
                  Add
                </Button>
              </div>

              {attendees.length > 0 && (
                <div className="space-y-2 bg-muted/50 rounded-lg p-3">
                  {attendees.map((attendee) => (
                    <div
                      key={attendee.email}
                      className="flex items-center justify-between bg-card p-2 rounded border border-border"
                    >
                      <div>
                        <span className="text-sm text-foreground block">
                          {attendee.email}
                        </span>
                        {attendee.responseStatus && (
                          <span className="text-xs text-muted-foreground">
                            {attendee.responseStatus}
                          </span>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeAttendee(attendee.email)}
                        className="transition-all duration-200 hover:bg-destructive/20 hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Email & Meet Options */}
            <div className="border-t border-b border-border py-4 space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendEmails}
                  onChange={(e) => setSendEmails(e.target.checked)}
                  className="w-4 h-4 rounded border-border"
                />
                <span className="text-sm font-medium">Send email invitations</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createMeet}
                  onChange={(e) => setCreateMeet(e.target.checked)}
                  disabled={!!event?.conferenceData}
                  className="w-4 h-4 rounded border-border disabled:opacity-50"
                />
                <span className="text-sm font-medium">
                  {event?.conferenceData ? "Google Meet Added" : "Add Google Meet"}
                </span>
              </label>
            </div>

            <div className="flex gap-2 justify-end pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || isPending}
                className="transition-all duration-200"
              >
                {isSubmitting || isPending ? "Updating..." : "Update Event"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
