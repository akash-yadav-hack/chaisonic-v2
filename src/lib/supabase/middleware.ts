import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";

const AUTH_CALLBACK_PATHS = new Set([
  "/callback",
  "/auth/callback",
  "/auth/google",
]);

const NO_CACHE_HEADERS = ["cache-control", "expires", "pragma"] as const;

/** Copy refreshed auth cookies + cache headers onto another response (required on Vercel). */
export function mergeSupabaseCookies(
  target: NextResponse,
  source: NextResponse,
) {
  for (const cookie of source.cookies.getAll()) {
    target.cookies.set(cookie.name, cookie.value);
  }
  for (const header of NO_CACHE_HEADERS) {
    const value = source.headers.get(header);
    if (value) target.headers.set(header, value);
  }
  return target;
}

export async function updateSession(request: NextRequest) {
  if (AUTH_CALLBACK_PATHS.has(request.nextUrl.pathname)) {
    return {
      supabaseResponse: NextResponse.next({ request }),
      user: null as { id: string } | null,
    };
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;

  return {
    supabaseResponse,
    user: sub ? { id: sub } : null,
  };
}
