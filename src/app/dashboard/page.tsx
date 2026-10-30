import { redirect } from "next/navigation";



export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  if (params.error) {
    redirect(`/login?error=${encodeURIComponent(params.error)}`);
  }
  redirect("/");
}
