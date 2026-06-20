import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const cookieStore = await cookies();
    const response = NextResponse.redirect(`${origin}${next}`);
    
    // Disable caching for the OAuth redirect response
    response.headers.set("Cache-Control", "no-store, max-age=0, must-revalidate");

    const supabase = createServerClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            try {
              for (const { name, value, options } of cookiesToSet) {
                cookieStore.set(name, value, options);
                response.cookies.set(name, value, options);
              }
            } catch (_error) {
              // Ignore if we cannot write cookies (e.g., from server components)
            }
          },
        },
      }
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return response;
    }
    console.error("[Auth Callback Error] exchangeCodeForSession failed:", error);
  } else {
    console.warn("[Auth Callback Warn] Authorization code missing in request URL query params.");
  }

  const errorResponse = NextResponse.redirect(`${origin}/login?error=auth_error`);
  errorResponse.headers.set("Cache-Control", "no-store, max-age=0, must-revalidate");
  return errorResponse;
}

