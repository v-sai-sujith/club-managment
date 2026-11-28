import type { ClubRow, CoordinatorProfileRow, EventRow, RegistrationRow } from '@repo/supabase';
import { redirect } from 'next/navigation';
import { createServerSideClient, createServiceClient } from '../../lib/supabase';
import { CoordinatorDashboardClient } from './CoordinatorDashboardClient';

export const revalidate = 0;

export type CoordinatorWithClub = CoordinatorProfileRow & {
  clubs: Pick<ClubRow, 'name' | 'logo_url'> | null;
};

export type DashboardEvent = EventRow & {
  clubs: Pick<ClubRow, 'name' | 'logo_url'> | null;
};

export type ClubRegistrationItem = RegistrationRow & {
  events: { title: string } | null;
  student_profiles: { name: string; college: string; phone: string } | null;
};

export default async function CoordinatorDashboard() {
  const supabase = await createServerSideClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const serviceClient = createServiceClient();

  const { data: coord, error: coordError } = await serviceClient
    .from('coordinator_profiles')
    .select('*, clubs(name, logo_url)')
    .eq('user_id', user.id)
    .single();

  if (coordError || !coord || coord.status !== 'approved') {
    const { data: profile } = await serviceClient
      .from('student_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profile) {
      redirect('/student');
    }

    redirect('/login?message=pending_approval');
  }

  const typedCoord = coord as unknown as CoordinatorWithClub;

  const { data: events } = await serviceClient
    .from('events')
    .select('*, clubs(name, logo_url)')
    .order('start_date', { ascending: true });

  const allEvents = (events || []) as unknown as DashboardEvent[];

  const myClubEventIds = allEvents
    .filter((e) => e.club_id === typedCoord.club_id)
    .map((e) => e.id);

  let clubRegistrations: ClubRegistrationItem[] = [];
  if (myClubEventIds.length > 0) {
    const { data: regs } = await serviceClient
      .from('registrations')
      .select('*, events(title), student_profiles(name, college, phone)')
      .in('event_id', myClubEventIds)
      .order('registered_at', { ascending: false });
    clubRegistrations = (regs || []) as unknown as ClubRegistrationItem[];
  }

  const { data: members } = await serviceClient
    .from('coordinator_profiles')
    .select('*')
    .eq('club_id', typedCoord.club_id);

  const clubMembers = members || [];

  const canManageEvents = ['president', 'vice_president'].includes(typedCoord.occupation);
  const isTreasurer = typedCoord.occupation === 'treasurer';

  return (
    <CoordinatorDashboardClient
      coord={typedCoord}
      allEvents={allEvents}
      clubRegistrations={clubRegistrations}
      clubMembers={clubMembers}
      canManageEvents={canManageEvents}
      isTreasurer={isTreasurer}
    />
  );
}
