import { createAdminServiceClient } from '../../../lib/supabase';
import { RegistrationsClient, type AdminRegistrationItem } from './RegistrationsClient';

export const revalidate = 0;

export default async function AdminRegistrationsPage() {
  const serviceClient = createAdminServiceClient();

  const { data } = await serviceClient
    .from('registrations')
    .select(
      'id, event_id, student_user_id, registered_at, ticket_code, attended, checked_in_at, events(title, clubs(name)), student_profiles(name, usn, profiles(email))'
    )
    .order('registered_at', { ascending: false })
    .limit(500);

  const items: AdminRegistrationItem[] = (data || []).map((row) => {
    const ev = row.events as unknown as { title: string; clubs: { name: string } | null } | null;
    const sp = row.student_profiles as unknown as {
      name: string;
      usn: string | null;
      profiles: { email: string } | null;
    } | null;
    return {
      id: row.id,
      ticketCode: row.ticket_code,
      attended: Boolean(row.attended),
      registeredAt: row.registered_at,
      eventTitle: ev?.title || 'Event',
      clubName: ev?.clubs?.name || 'Club',
      studentName: sp?.name || 'Student',
      studentEmail: sp?.profiles?.email || '',
      usn: sp?.usn || null,
    };
  });

  return <RegistrationsClient registrations={items} />;
}
