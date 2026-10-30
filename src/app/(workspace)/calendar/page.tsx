import { CalendarView } from "@/components/calendar/calendar-view";
import { requireAuth } from "@/lib/auth";

export default async function CalendarPage() {
  await requireAuth();
  return <CalendarView />;
}
