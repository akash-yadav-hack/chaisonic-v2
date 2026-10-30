import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createClient();

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("Supabase callback error:", error.message);
      console.error("Supabase error details:", error);
    } else {
      console.log("Supabase session exchange successful");

      return NextResponse.redirect(new URL(next, origin));
    }
  } else {
    console.error("Supabase callback: authorization code is missing");
  }

  return NextResponse.redirect(new URL("/login?error=auth_error", origin));
}
