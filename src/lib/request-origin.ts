import type { NextRequest } from "next/server";

/** Public origin behind ngrok / Vercel (request.url alone is often localhost). */
export function getRequestOrigin(request: NextRequest | Request): string {
  const headers =
    request instanceof Request ? request.headers : request.headers;

  const forwardedHost = headers.get("x-forwarded-host");
  const forwardedProto = headers.get("x-forwarded-proto");

  if (forwardedHost) {
    const proto = forwardedProto?.split(",")[0]?.trim() || "https";
    return `${proto}://${forwardedHost.split(",")[0]?.trim()}`;
  }

  return new URL(request.url).origin;
}
