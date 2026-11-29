import { createAdminServiceClient } from '../../../lib/supabase';
import { EventsClient, type AdminEventItem } from './EventsClient';

export const revalidate = 0;

export default async function AdminEventsPage() {
  const serviceClient = createAdminServiceClient();

  const [{ data: events }, { data: regs }] = await Promise.all([
    serviceClient
      .from('events')
      .select('*, clubs(name)')
      .order('start_date', { ascending: false }),
    serviceClient.from('registrations').select('event_id'),
  ]);

  const regCounts: Record<string, number> = {};
  for (const r of regs || []) {
    regCounts[r.event_id] = (regCounts[r.event_id] || 0) + 1;
  }

  const eventItems: AdminEventItem[] = (events || []).map((e) => ({
    id: e.id,
    title: e.title,
    club_name: (e.clubs as unknown as { name: string } | null)?.name || 'Campus Club',
    mode: e.mode,
    status: e.status,
    venue: e.venue,
    capacity: e.capacity,
    registrations_count: regCounts[e.id] || 0,
    start_date: e.start_date,
    end_date: e.end_date,
  }));

  return <EventsClient initialEvents={eventItems} />;
}
