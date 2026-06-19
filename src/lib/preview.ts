/**
 * Extract plain text preview from HTML email content
 */
export function getEmailPreview(html: string | undefined): string {
  if (!html) return "";

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    return doc.body.textContent?.trim() || "";
  } catch {
    return html;
  }
}
