import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { getRequestOrigin } from "@/lib/request-origin";

/**
 * Server-side Google OAuth start — stores PKCE verifier in Set-Cookie before redirect.
 * Client-side signInWithOAuth often loses state behind ngrok / cross-origin dev.
 */
export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const redirectTo = `${origin}/callback`;

  const pendingCookies: {
    name: string;
    value: string;
    options?: Parameters<NextResponse["cookies"]["set"]>[2];
  }[] = [];
  let pendingHeaders: Record<string, string> = {};

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          pendingCookies.length = 0;
          pendingCookies.push(...cookiesToSet);
          pendingHeaders = headers;
        },
      },
    },
  );

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
    },
  });

  if (error || !data.url) {
    console.error("Google OAuth start failed:", error?.message);
    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent(error?.message ?? "oauth_start_failed")}`,
        origin,
      ),
    );
  }

  const redirectResponse = NextResponse.redirect(data.url);
  for (const { name, value, options } of pendingCookies) {
    redirectResponse.cookies.set(name, value, options);
  }
  for (const [key, value] of Object.entries(pendingHeaders)) {
    redirectResponse.headers.set(key, value);
  }

  return redirectResponse;
}
