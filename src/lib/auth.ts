import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function userFromClaims(): Promise<User | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims as
    | { sub?: string; email?: string; [key: string]: unknown }
    | undefined;

  if (error || !claims?.sub) {
    return null;
  }

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : undefined,
    app_metadata: {},
    user_metadata: {},
    aud: "authenticated",
    created_at: "",
  } as User;
}

/**
 * Ensures the user is authenticated (JWT verified via getClaims — no extra refresh).
 */
export async function requireAuth() {
  const user = await userFromClaims();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function getUser() {
  try {
    return await userFromClaims();
  } catch {
    return null;
  }
}

export async function getAuthenticatedUserOrThrow(): Promise<User> {
  const user = await userFromClaims();
  if (!user) {
    throw new Error("Unauthorized: User must be logged in");
  }
  return user;
}
