import { createAdminServiceClient } from '../../../lib/supabase';
import { ClubsClient } from './ClubsClient';

export const revalidate = 0;

export default async function AdminClubsPage() {
  const serviceClient = createAdminServiceClient();

  const [{ data: clubs }, { data: events }, { data: coords }] = await Promise.all([
    serviceClient.from('clubs').select('*').order('name', { ascending: true }),
    serviceClient.from('events').select('id, club_id'),
    serviceClient.from('coordinator_profiles').select('user_id, club_id, status'),
  ]);

  const eventCounts: Record<string, number> = {};
  for (const e of events || []) {
    eventCounts[e.club_id] = (eventCounts[e.club_id] || 0) + 1;
  }

  const coordCounts: Record<string, number> = {};
  for (const c of coords || []) {
    if (c.status === 'approved') {
      coordCounts[c.club_id] = (coordCounts[c.club_id] || 0) + 1;
    }
  }

  return (
    <ClubsClient
      initialClubs={clubs || []}
      eventCounts={eventCounts}
      coordCounts={coordCounts}
    />
  );
}
