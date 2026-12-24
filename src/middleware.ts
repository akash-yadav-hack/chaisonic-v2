// src/middleware.ts — must live under src/ when using src/app (root middleware.ts is ignored)
import { type NextRequest, NextResponse } from "next/server";
import { completeOAuthCodeExchange } from "@/lib/supabase/oauth-exchange";
import {
  mergeSupabaseCookies,
  updateSession,
} from "@/lib/supabase/middleware";

const publicRoutes = [
  "/login",
  "/signup",
  "/callback",
  "/auth/callback",
  "/auth/google",
  "/api/auth/callback",
  "/api/webhooks",
  "/api/corsair/callback",
];

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (request.nextUrl.searchParams.has("error") && pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  const oauthResponse = await completeOAuthCodeExchange(request);
  if (oauthResponse) {
    return oauthResponse;
  }

  const { supabaseResponse, user } = await updateSession(request);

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
    const redirectResponse = NextResponse.redirect(
      new URL("/dashboard", request.url),
    );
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
