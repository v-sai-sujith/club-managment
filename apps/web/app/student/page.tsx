import { redirect } from 'next/navigation';
import { createServerSideClient, createServiceClient } from '../../lib/supabase';
import { getCachedEvents, getUserNotifications } from '../../lib/queries';
import {
  StudentDashboardClient,
  type StudentAnnouncementItem,
  type StudentMembershipItem,
  type StudentRegistrationItem,
} from './StudentDashboardClient';

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export const revalidate = 0;

export default async function StudentPortalPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const activeTab = typeof params.tab === 'string' ? params.tab : 'events';

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const serviceClient = createServiceClient();

  const { data: profile } = await serviceClient
    .from('student_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!profile) {
    const { data: coord } = await serviceClient
      .from('coordinator_profiles')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (coord) redirect('/coordinator');
    redirect('/get-started');
  }

  // Fetch registrations with events and club metadata
  const { data: regsData } = await serviceClient
    .from('registrations')
    .select('id, event_id, ticket_code, attended, checked_in_at, registered_at, events(*, clubs(id, name, slug, logo_url, category))')
    .eq('student_user_id', user.id)
    .order('registered_at', { ascending: false });

  const registrations: StudentRegistrationItem[] = (regsData || []).map((row) => ({
    id: row.id,
    event_id: row.event_id,
    ticket_code: row.ticket_code,
    attended: Boolean(row.attended),
    checked_in_at: row.checked_in_at,
    registered_at: row.registered_at,
    event: (row.events as unknown as StudentRegistrationItem['event']) || null,
  }));

  // Fetch club memberships cleanly (tolerant before new SQL migration is applied)
  let memberships: StudentMembershipItem[] = [];
  const { data: memData, error: memError } = await serviceClient
    .from('club_memberships')
    .select('*, clubs(id, name, slug, category, logo_url, description)')
    .eq('student_user_id', user.id)
    .order('joined_at', { ascending: false });

  if (!memError && memData) {
    memberships = memData.map((row) => ({
      ...row,
      club: (row.clubs as unknown as StudentMembershipItem['club']) || null,
    }));
  }

  // Fetch announcements for student's approved clubs
  const approvedClubIds = memberships.filter((m) => m.status === 'approved').map((m) => m.club_id);
  let announcements: StudentAnnouncementItem[] = [];
  if (approvedClubIds.length > 0) {
    const { data: annData, error: annError } = await serviceClient
      .from('club_announcements')
      .select('*, clubs(name, slug, logo_url)')
      .in('club_id', approvedClubIds)
      .order('created_at', { ascending: false })
      .limit(20);

    if (!annError && annData) {
      announcements = annData.map((row) => ({
        ...row,
        club: (row.clubs as unknown as StudentAnnouncementItem['club']) || null,
      }));
    }
  }

  const registeredEventIds = new Set(registrations.map((r) => r.event_id));
  const [allEvents, notifications] = await Promise.all([
    getCachedEvents(),
    getUserNotifications(user.id),
  ]);

  const recommendedEvents = allEvents
    .filter((ev) => ev.status !== 'past' && !registeredEventIds.has(ev.id))
    .slice(0, 3);

  return (
    <StudentDashboardClient
      activeTab={activeTab}
      profile={profile}
      userEmail={user.email || ''}
      registrations={registrations}
      memberships={memberships}
      announcements={announcements}
      recommendedEvents={recommendedEvents}
      notifications={notifications}
    />
  );
}
