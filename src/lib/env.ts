import { z } from "zod";

const isServer = typeof window === "undefined";

if (isServer) {
  // Only import and load dotenv in Node.js runtime (not in the browser bundle)
  import("dotenv").then((dotenv) => {
    dotenv.config({ path: ".env.local" });
  }).catch(() => {});
}

// 1. Define Schemas
const clientSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().default("https://placeholder.supabase.co"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).default("placeholder_key"),
});

const serverSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().optional(),
});

// 2. Validate Client Variables (Always, with build-time fallback)
const clientParsed = clientSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || (process.env.NODE_ENV === "production" ? undefined : "https://placeholder.supabase.co"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || (process.env.NODE_ENV === "production" ? undefined : "placeholder_key"),
});

const clientData = clientParsed.success ? clientParsed.data : {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "placeholder_key",
};

// 3. Validate Server Variables (Only on Server)
let serverData: z.infer<typeof serverSchema> = {
  DATABASE_URL: process.env.DATABASE_URL,
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY as string,
};

if (isServer) {
  const serverParsed = serverSchema.safeParse(serverData);
  if (serverParsed.success) {
    serverData = serverParsed.data;
  }
}

// 4. Export Combined
export const env = {
  ...clientData,
  ...serverData,
};
