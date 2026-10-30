import { ServiceShell } from "@/components/workspace/service-shell";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ServiceShell>{children}</ServiceShell>;
}
