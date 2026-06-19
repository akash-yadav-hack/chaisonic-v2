function generateBoundary(): string {
  return `boundary_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

function base64Encode(str: string): string {
  const binaryString = unescape(encodeURIComponent(str));
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return Buffer.from(bytes).toString("base64");
}

function getContentTransferEncoding(mimeType: string): string {
  if (mimeType.startsWith("text/")) {
    return "quoted-printable";
  }
  return "base64";
}

export async function buildMimeEmail(
  from: string,
  to: string,
  subject: string,
  body: string,
  cc?: string,
  bcc?: string,
  attachmentFiles?: (File | { name: string; content: string; type: string })[],
): Promise<string> {
  const headers: string[] = [
    `From: ${from}`,
    `To: ${to}`,
  ];

  if (cc) {
    headers.push(`Cc: ${cc}`);
  }

  headers.push(`Subject: ${subject}`);
  headers.push("MIME-Version: 1.0");

  // If no attachments, send as simple HTML email
  if (!attachmentFiles || attachmentFiles.length === 0) {
    headers.push("Content-Type: text/html; charset=utf-8");
    headers.push("Content-Transfer-Encoding: quoted-printable");

    const emailMessage = headers.join("\r\n") + "\r\n\r\n" + body;
    const binaryString = unescape(encodeURIComponent(emailMessage));
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const base64 = Buffer.from(bytes).toString("base64");
    return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
  }

  // Build multipart MIME message with attachments
  const boundary = generateBoundary();
  headers.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);

  let message = headers.join("\r\n") + "\r\n\r\n";

  // HTML body part
  message += `--${boundary}\r\n`;
  message += "Content-Type: text/html; charset=utf-8\r\n";
  message += "Content-Transfer-Encoding: quoted-printable\r\n\r\n";
  message += body + "\r\n\r\n";

  // Process attachments
  for (const attachment of attachmentFiles) {
    const fileName = attachment.name;
    const mimeType = attachment.type || "application/octet-stream";
    const isText = mimeType.startsWith("text/");

    let base64Content: string;

    if (attachment instanceof File) {
      const buffer = await attachment.arrayBuffer();
      base64Content = Buffer.from(buffer).toString("base64");
    } else {
      base64Content = isText
        ? Buffer.from(attachment.content).toString("base64")
        : attachment.content;
    }

    message += `--${boundary}\r\n`;
    message += `Content-Type: ${mimeType}; name="${fileName}"\r\n`;
    message += "Content-Disposition: attachment; filename=\"" + fileName + "\"\r\n";
    message += "Content-Transfer-Encoding: base64\r\n\r\n";

    // Add base64 content in chunks of 76 characters (RFC 2045)
    for (let i = 0; i < base64Content.length; i += 76) {
      message += base64Content.substring(i, i + 76) + "\r\n";
    }
    message += "\r\n";
  }

  // End boundary
  message += `--${boundary}--\r\n`;

  // Convert message to base64url format for Gmail API
  const binaryString = unescape(encodeURIComponent(message));
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const base64 = Buffer.from(bytes).toString("base64");
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}
