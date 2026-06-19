import React from "react";
import { EmailPreviewCard } from "@/components/ai/email-preview-card";
import { EventPreviewCard } from "@/components/ai/event-preview-card";

/**
 * Custom renderer for AI message tool results
 * Handles special component rendering for email previews and other rich content
 */
export function renderAIMessageComponent(data: any): React.ReactNode | null {
  if (!data || typeof data !== "object") return null;

  // Email preview display
  if (data.type === "email_display") {
    return (
      <EmailPreviewCard
        messageId={data.messageId}
        from={data.from}
        to={data.to}
        subject={data.subject}
        snippet={data.snippet}
        body={data.body}
        date={data.date}
        labelIds={data.labelIds}
        labelNames={data.labelNames}
        isUnread={data.isUnread}
        hasAttachments={data.hasAttachments}
      />
    );
  }

  // Email preview card via render_email tool
  if (data.component === "email_preview_card") {
    const props = data.props || data;
    return (
      <EmailPreviewCard
        messageId={props.messageId}
        from={props.from}
        to={props.to}
        subject={props.subject}
        snippet={props.snippet}
        body={props.body}
        date={props.date}
        labelIds={props.labelIds}
        labelNames={props.labelNames}
        isUnread={props.isUnread}
        hasAttachments={props.hasAttachments}
      />
    );
  }

  // Calendar event preview display
  if (data.type === "event_display") {
    return (
      <EventPreviewCard
        eventId={data.eventId}
        summary={data.summary}
        description={data.description}
        location={data.location}
        startTime={data.startTime}
        endTime={data.endTime}
        attendees={data.attendees}
        organizer={data.organizer}
        status={data.status}
        visibility={data.visibility}
        transparency={data.transparency}
        htmlLink={data.htmlLink}
      />
    );
  }

  return null;
}

/**
 * Check if a message part should be rendered as a custom component
 */
export function isCustomComponent(content: any): boolean {
  if (typeof content !== "object") return false;
  return content.type === "email_display" || content.component === "email_preview_card";
}

/**
 * Extract custom components from a message
 * Useful for preprocessing AI responses to find and render special content
 */
export function extractCustomComponents(data: any): any[] {
  const components: any[] = [];

  if (!data) return components;

  // If the data itself is a component
  if (isCustomComponent(data)) {
    components.push(data);
  }

  // If it's an array, check each element
  if (Array.isArray(data)) {
    data.forEach((item) => {
      if (isCustomComponent(item)) {
        components.push(item);
      }
    });
  }

  // If it has a data property
  if (data.data && isCustomComponent(data.data)) {
    components.push(data.data);
  }

  return components;
}
