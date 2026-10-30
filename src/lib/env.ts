import { z } from "zod";

const isServer = typeof window === "undefined";

if (isServer) {
  import("dotenv")
    .then((dotenv) => {
      dotenv.config({ path: ".env.local" });
    })
    .catch(() => {});
}

const clientSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

const serverSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().optional(),
});

function requirePublicEnv() {
  const parsed = clientSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  if (parsed.success) {
    return parsed.data;
  }

  if (process.env.NODE_ENV === "production") {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_* env vars. Set them in Vercel for Production AND Preview (including build).",
      parsed.error.format(),
    );
    throw new Error("Invalid public Supabase environment variables");
  }

  return {
    NEXT_PUBLIC_SUPABASE_URL:
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://placeholder.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "placeholder_key",
  };
}

const clientData = requirePublicEnv();

let serverData: z.infer<typeof serverSchema> = {
  DATABASE_URL: process.env.DATABASE_URL,
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
};

if (isServer) {
  const serverParsed = serverSchema.safeParse(serverData);
  if (serverParsed.success) {
    serverData = serverParsed.data;
  }
}

export const env = {
  ...clientData,
  ...serverData,
};
