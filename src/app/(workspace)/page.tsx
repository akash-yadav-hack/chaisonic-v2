import { redirect } from "next/navigation";
import { WorkspaceDashboard } from "@/components/workspace/workspace-dashboard";
import { requireAuth } from "@/lib/auth";

export default async function WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const params = await searchParams;

  // Supabase returns ?code= on Site URL (/). Exchange via route handler (sets cookies).
  if (params.code) {
    redirect(
      `/api/auth/callback?code=${encodeURIComponent(params.code)}`,
    );
  }

  await requireAuth();
  return <WorkspaceDashboard />;
}
