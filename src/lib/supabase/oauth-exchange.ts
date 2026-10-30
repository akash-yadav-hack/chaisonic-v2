import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/request-origin";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/**
 * Supabase returns ?code= on Site URL (/). Rewrite does not reliably hit route handlers
 * when / is a page route — exchange here and redirect with session cookies set.
 */
export async function completeOAuthCodeExchange(
  request: NextRequest,
): Promise<NextResponse | null> {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return null;

  const pathname = request.nextUrl.pathname;
  if (pathname.startsWith("/api/")) return null;

  const origin = getRequestOrigin(request);
  const response = NextResponse.redirect(new URL("/", origin));

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("[oauth] exchange failed:", error.message, error.code);
    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent(error.message)}`,
        origin,
      ),
    );
  }

  console.log("[oauth] session established → /");
  return response;
}
