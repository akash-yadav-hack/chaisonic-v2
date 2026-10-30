import { MailView } from "@/components/mail/mail-view";
import { requireAuth } from "@/lib/auth";

export default async function MailPage() {
  await requireAuth();
  return <MailView />;
}
