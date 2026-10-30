// middleware.ts
import { type NextRequest, NextResponse } from "next/server";
import {
  mergeSupabaseCookies,
  updateSession,
} from "@/lib/supabase/middleware";

const publicRoutes = [
  "/login",
  "/signup",
  "/callback",
  "/auth/callback",
  "/api/webhooks",
  "/api/corsair/callback",
];

export async function middleware(request: NextRequest) {
  const { supabaseResponse, user } = await updateSession(request);

  const pathname = request.nextUrl.pathname;
  const isPublicRoute =
    pathname === "/" ||
    publicRoutes.some(
      (route) => pathname === route || pathname.startsWith(`${route}/`),
    );

  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", pathname);
    const redirectResponse = NextResponse.redirect(url);
    mergeSupabaseCookies(redirectResponse, supabaseResponse);
    return redirectResponse;
  }

  if (user && (pathname === "/login" || pathname === "/signup")) {
    const redirectResponse = NextResponse.redirect(new URL("/", request.url));
    mergeSupabaseCookies(redirectResponse, supabaseResponse);
    return redirectResponse;
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
