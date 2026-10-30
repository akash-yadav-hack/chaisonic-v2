import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";

const AUTH_CALLBACK_PATHS = new Set(["/callback", "/auth/callback"]);

function isRefreshTokenError(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return (
    error.code === "refresh_token_not_found" ||
    error.message?.toLowerCase().includes("refresh token") === true
  );
}

export async function updateSession(request: NextRequest) {
  // OAuth callback must not call getUser() — stale cookies trigger refresh_token_not_found
  // and can clear PKCE cookies before exchangeCodeForSession runs.
  if (AUTH_CALLBACK_PATHS.has(request.nextUrl.pathname)) {
    return {
      supabaseResponse: NextResponse.next({ request }),
      user: null,
    };
  }

  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (isRefreshTokenError(error)) {
    await supabase.auth.signOut();
    return { supabaseResponse, user: null };
  }

  return { supabaseResponse, user: user ?? null };
}
