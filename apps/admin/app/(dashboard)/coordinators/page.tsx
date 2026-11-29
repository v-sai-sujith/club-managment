import { createAdminServiceClient } from '../../../lib/supabase';
import {
  CoordinatorsReviewClient,
  type CoordinatorApplicationItem,
} from './CoordinatorsReviewClient';

export const revalidate = 0;

export default async function AdminCoordinatorsPage() {
  const serviceClient = createAdminServiceClient();

  const { data } = await serviceClient
    .from('coordinator_profiles')
    .select('*, clubs(name, category), profiles(email, created_at)')
    .order('name', { ascending: true });

  const coordinators: CoordinatorApplicationItem[] = (data || []).map((row) => {
    const profileMeta = row.profiles as unknown as { email: string; created_at: string } | null;
    return {
      user_id: row.user_id,
      name: row.name,
      college: row.college,
      phone: row.phone,
      club_id: row.club_id,
      occupation: row.occupation,
      status: row.status,
      photo_url: row.photo_url,
      proof_url: row.proof_of_occupation_url,
      review_notes: row.review_notes,
      reviewed_at: row.reviewed_at,
      created_at: profileMeta?.created_at || new Date().toISOString(),
      club_name: (row.clubs as unknown as { name: string } | null)?.name || 'Unknown Club',
      email: profileMeta?.email || '',
    };
  });

  return <CoordinatorsReviewClient initialApplications={coordinators} />;
}
