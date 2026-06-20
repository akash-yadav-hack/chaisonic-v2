// middleware.ts
import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// 1. Fixed: Added exact match for '/auth/callback' and webhook/callback endpoints
const publicRoutes = ["/", "/login", "/signup", "/callback", "/auth/callback", "/api/webhooks", "/api/corsair/callback"];

export async function middleware(request: NextRequest) {
  // Get the response object containing the cookie headers from Supabase
  const { supabaseResponse, user } = await updateSession(request);

  const isPublicRoute = publicRoutes.some(
    (route) =>
      request.nextUrl.pathname === route ||
      request.nextUrl.pathname.startsWith(`${route}/`),
  );

  // 2. If unauthenticated and trying to access a private route
  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", request.nextUrl.pathname);

    // Create the redirect response
    const redirectResponse = NextResponse.redirect(url);

    // CRITICAL FIX: Copy the updated cookies to the redirect response
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value);
    });

    return redirectResponse;
  }

  // 3. If authenticated and trying to hit login/signup pages
  if (
    user &&
    (request.nextUrl.pathname === "/login" ||
      request.nextUrl.pathname === "/signup")
  ) {
    const redirectResponse = NextResponse.redirect(new URL("/dashboard", request.url));

    // CRITICAL FIX: Copy the updated cookies to the redirect response
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value);
    });

    return redirectResponse;
  }

  // Otherwise, return the safe supabaseResponse carrying all fresh cookies
  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};