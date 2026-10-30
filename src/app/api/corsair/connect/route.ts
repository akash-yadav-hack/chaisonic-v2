import { generateOAuthUrl } from "corsair/oauth";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getRequestOrigin } from "@/lib/request-origin";
import { corsair } from "@/server/corsair";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pluginId = searchParams.get("plugin");

    if (!pluginId) {
      return NextResponse.json(
        { error: "Plugin ID is required" },
        { status: 400 },
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const origin = getRequestOrigin(request);
    const redirectUri = `${origin}/api/corsair/callback`;

    const result = await generateOAuthUrl(corsair, pluginId, {
      tenantId: user.id,
      redirectUri,
    });

    return NextResponse.json({ url: result.url });
  } catch (error) {
    console.error("Error generating OAuth URL:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Internal Server Error",
      },
      { status: 500 },
    );
  }
}
