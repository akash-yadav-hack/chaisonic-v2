import { ServiceShell } from "@/components/workspace/service-shell";
import { requireAuth } from "@/lib/auth";



export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAuth();

  return <ServiceShell>{children}</ServiceShell>;
}
