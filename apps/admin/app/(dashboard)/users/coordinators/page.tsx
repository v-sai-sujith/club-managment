import { createAdminServiceClient } from '../../../../lib/supabase';
import {
  CoordinatorsClient,
  type ApprovedCoordinatorRow,
} from './CoordinatorsClient';

export const revalidate = 0;

export default async function AdminApprovedCoordinatorsPage() {
  const serviceClient = createAdminServiceClient();

  const { data } = await serviceClient
    .from('coordinator_profiles')
    .select('*, clubs(name), profiles(email, role)')
    .eq('status', 'approved')
    .order('created_at', { ascending: false });

  const coordinators: ApprovedCoordinatorRow[] = (data || []).map((row) => ({
    user_id: row.user_id,
    name: row.name,
    college: row.college,
    phone: row.phone,
    occupation: row.occupation,
    photo_url: row.photo_url,
    club_name: (row.clubs as unknown as { name: string } | null)?.name || 'Club',
    email: (row.profiles as unknown as { email: string; role: string } | null)?.email || '',
    account_role:
      ((row.profiles as unknown as { email: string; role: string } | null)?.role as
        | 'student'
        | 'coordinator'
        | 'admin') || 'coordinator',
  }));

  return <CoordinatorsClient initialCoordinators={coordinators} />;
}
