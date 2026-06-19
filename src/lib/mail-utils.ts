import type { MIMEPart } from "@/types";

const DATE_FORMAT = new Intl.DateTimeFormat([], {
  month: "short",
  day: "numeric",
});

export function extractBodyFromPayload(
  part: MIMEPart | null | undefined,
): string | undefined {
  if (!part) return undefined;

  let html: string | undefined;
  let text: string | undefined;

  const traverse = (p: MIMEPart | null | undefined): void => {
    if (!p) return;

    if (p.body?.data) {
      try {
        const normalized = p.body.data.replace(/-/g, "+").replace(/_/g, "/");
        const decoded = Buffer.from(normalized, "base64").toString("utf-8");
        const mime = p.mimeType?.toLowerCase() || "";

        if (mime.includes("text/html")) html = decoded;
        else if (mime.includes("text/plain") && !text) text = decoded;
      } catch {
        // ignore errors
      }
    }

    p.parts?.forEach((sub) => traverse(sub as MIMEPart));
  };

  traverse(part);
  return html || text;
}

export function parseMessageDate(
  headerValue?: string | null,
  fallback?: string | number | Date | null,
): { dateValue: Date; dateString: string } {
  let date: Date | null = null;

  if (headerValue) {
    const parsed = new Date(headerValue);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }

  if (!date && fallback) {
    const parsed = new Date(Number(fallback) || fallback);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }

  date = date || new Date();
  return { dateValue: date, dateString: DATE_FORMAT.format(date) };
}

export function extractEmailHeaders(
  headers?: Array<{ name?: string; value?: string }>,
): {
  subject: string;
  sender: string;
  to: string;
  dateValue: Date | null;
  dateString: string;
} {
  let subject = "";
  let sender = "";
  let to = "";
  let dateValue: Date | null = null;
  let dateString = "";

  headers?.forEach((h) => {
    const name = h.name?.toLowerCase();
    if (name === "subject") subject = h.value || "";
    else if (name === "from") sender = h.value || "";
    else if (name === "to") to = h.value || "";
    else if (name === "date" && h.value) {
      const parsed = parseMessageDate(h.value);
      dateValue = parsed.dateValue;
      dateString = parsed.dateString;
    }
  });

  return { subject, sender, to, dateValue, dateString };
}

export function classifyEmailSnippet(snippet: string): {
  category: "inbox" | "vip" | "newsletter";
  priority: "high" | "normal" | "low";
} {
  const text = (snippet || "").toLowerCase();

  const isNewsletter = /promo|newsletter|digest|weekly|subscribe|marketing/.test(text);
  const isVip = /urgent|sync|lead|boss|team|roadmap|meeting/.test(text);
  const isHighPriority = /urgent|immediate|deadline|important|critical/.test(text);

  return {
    category: isNewsletter ? "newsletter" : isVip ? "vip" : "inbox",
    priority: isHighPriority ? "high" : isNewsletter ? "low" : "normal",
  };
}
