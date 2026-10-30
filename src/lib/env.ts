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
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

const serverSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().optional(),
});

// 2. Validate Client Variables (Always)
const clientParsed = clientSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});

if (!clientParsed.success) {
  console.error(
    "❌ Invalid Public environment variables:",
    JSON.stringify(clientParsed.error.format(), null, 2),
  );
  throw new Error("Invalid Public environment variables");
}

// 3. Validate Server Variables (Only on Server)
let serverData: z.infer<typeof serverSchema> = {
  DATABASE_URL: process.env.DATABASE_URL,
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY as string,
};

if (isServer) {
  const serverParsed = serverSchema.safeParse(serverData);
  if (!serverParsed.success) {
    console.error(
      "❌ Invalid Server environment variables:",
      JSON.stringify(serverParsed.error.format(), null, 2),
    );
    throw new Error("Invalid Server environment variables");
  }
  serverData = serverParsed.data;
}

// 4. Export Combined (Server variables will be undefined on client, which is correct)
export const env = {
  ...clientParsed.data,
  ...serverData,
};
