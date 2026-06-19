"use client";

import { useState } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { useCreateEventMutation, useCalendarPreferences } from "@/tanstack/queries/calendar.query";
import { toast } from "sonner";
import { X, CalendarDays, Loader2, Video, Mail, Plus } from "lucide-react";
import { ColorPicker } from "./color-picker";
import { COLOR_TO_GOOGLE_CALENDAR_ID } from "@/lib/color-palette";
import type { CreateEventInput, Attendee, ColorTag } from "@/types";

const createEventSchema = z.object({
  summary: z.string().min(1, "Event title is required").max(255),
  description: z.string().optional(),
  location: z.string().optional(),
  startDate: z.string().min(1, "Start date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endDate: z.string().min(1, "End date is required"),
  endTime: z.string().min(1, "End time is required"),
});

type CreateEventFormData = z.infer<typeof createEventSchema>;

interface CreateEventModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate?: Date;
}

export function CreateEventModal({
  open,
  onOpenChange,
  selectedDate,
}: CreateEventModalProps) {
  const { mutate: createEvent, isPending } = useCreateEventMutation();
  const { data: preferences } = useCalendarPreferences();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [attendeeEmail, setAttendeeEmail] = useState("");
  const [sendEmails, setSendEmails] = useState(true);
  const [createMeet, setCreateMeet] = useState(false);
  const [colorTag, setColorTag] = useState<ColorTag | undefined>();
  const userTimezone = preferences?.timeZone || "UTC";

  const defaultDate = selectedDate?.toISOString().split("T")[0] || "";

  const form = useForm<CreateEventFormData>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      summary: "",
      description: "",
      location: "",
      startDate: defaultDate,
      startTime: "09:00",
      endDate: defaultDate,
      endTime: "10:00",
    },
  });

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

  const onSubmit = async (data: CreateEventFormData) => {
    setIsSubmitting(true);
    try {
      const payload: CreateEventInput = {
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
        ...(createMeet && { conferenceDataVersion: 1 }),
      };

      createEvent(payload, {
        onSuccess: () => {
          toast.success("Event created successfully");
          onOpenChange(false);
          form.reset();
          setAttendees([]);
          setSendEmails(true);
          setCreateMeet(false);
          setColorTag(undefined);
        },
        onError: (error) => {
          toast.error(
            error instanceof Error ? error.message : "Failed to create event"
          );
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:min-w-2xl p-0 gap-0 overflow-hidden border-border  shadow-lg flex flex-col max-h-[85vh]">

        {/* Header Panel */}
        <DialogHeader className="px-6 py-4 border-b border-border bg-muted/20 shrink-0">
          <DialogTitle className="text-base font-semibold text-foreground flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary shrink-0" />
            Create Workspace Event
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-0.5">
            Configure parameters and blocks for your upcoming calendar interval.
          </DialogDescription>
        </DialogHeader>

        {/* Form Content Scroll Layer */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-6 space-y-5">

            {/* Event Title */}
            <FormField
              control={form.control}
              name="summary"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-xs font-semibold">Event Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Product Synchronization sync" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Date-Time Grid Bounds */}
            <div className="bg-muted/30 border border-border rounded-xl p-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem className="space-y-1.5">
                      <FormLabel className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Start Date</FormLabel>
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
                    <FormItem className="space-y-1.5">
                      <FormLabel className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Start Time</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-border pt-3">
                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem className="space-y-1.5">
                      <FormLabel className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">End Date</FormLabel>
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
                    <FormItem className="space-y-1.5">
                      <FormLabel className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">End Time</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Description Details */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-xs font-semibold">Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Specify context holds or meeting agendas..."
                      {...field}
                      className="min-h-[70px] resize-none"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Location */}
            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-xs font-semibold">Location</FormLabel>
                  <FormControl>
                    <Input placeholder="Conference Room or Digital Node link" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Color Picker */}
            <div className="space-y-1.5">
              <FormLabel className="text-xs font-semibold">Categorization Color</FormLabel>
              <div className="p-1 rounded-xl border border-border bg-card">
                <ColorPicker value={colorTag} onChange={setColorTag} />
              </div>
            </div>

            {/* Attendees Section */}
            <div className="border border-border rounded-xl p-4 space-y-3 bg-card/40">
              <FormLabel className="text-xs font-semibold block">Participants</FormLabel>
              <div className="flex gap-2">
                <Input
                  placeholder="colleague@workspace.com"
                  value={attendeeEmail}
                  onChange={(e) => setAttendeeEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addAttendee();
                    }
                  }}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addAttendee}
                  className="gap-1 px-3 shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" /> Invite
                </Button>
              </div>

              {attendees.length > 0 && (
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                  {attendees.map((attendee) => (
                    <div
                      key={attendee.email}
                      className="flex items-center justify-between bg-background border border-border rounded-lg p-1.5 pl-3"
                    >
                      <span className="text-xs font-medium truncate pr-3">
                        {attendee.email}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeAttendee(attendee.email)}
                        className="h-6 w-6 rounded-md text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Options Checkbox Grid */}
            <div className="border border-border rounded-xl p-4 space-y-3.5 bg-card/20">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="sendEmails"
                  checked={sendEmails}
                  onCheckedChange={(checked) => setSendEmails(!!checked)}
                />
                <label htmlFor="sendEmails" className="text-xs font-medium cursor-pointer flex items-center gap-1.5 leading-none select-none">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" /> Dispatch email invitations
                </label>
              </div>

              <div className="flex items-start gap-3 border-t border-border pt-3.5">
                <Checkbox
                  id="createMeet"
                  checked={createMeet}
                  onCheckedChange={(checked) => setCreateMeet(!!checked)}
                />
                <label htmlFor="createMeet" className="text-xs font-medium cursor-pointer flex items-center gap-1.5 leading-none select-none">
                  <Video className="h-3.5 w-3.5 text-muted-foreground" /> Generate Google Meet channel
                </label>
              </div>
            </div>

            {/* Modal Bottom Actions */}
            <div className="flex gap-2 justify-end pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting || isPending}
              >
                {isSubmitting || isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Event"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}