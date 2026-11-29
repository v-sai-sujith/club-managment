import { createServiceClient, isSupabaseConfigured } from '../../lib/supabase';
import {
  getCachedClubs,
  getCachedEvents,
  getCurrentSessionContext,
  getUserNotifications,
} from '../../lib/queries';
import { logoutAction } from '../actions/auth';
import { AppShell } from '../components/AppShell';
import { PublicNavbar } from '../components/PublicNavbar';
import { ClubsDirectoryClient, type ClubDirectoryItem } from './ClubsDirectoryClient';

export const revalidate = 0;

export default async function ClubsDirectoryPage() {
  const [session, clubs, events] = await Promise.all([
    getCurrentSessionContext(),
    getCachedClubs(false),
    getCachedEvents(),
  ]);

  const memberCountByClub: Record<string, number> = {};
  const coordCountByClub: Record<string, number> = {};
  const myStatusByClub: Record<string, 'pending' | 'approved' | 'rejected'> = {};

  if (isSupabaseConfigured()) {
    const serviceClient = createServiceClient();
    const [{ data: coords }, { data: memberships }] = await Promise.all([
      serviceClient.from('coordinator_profiles').select('club_id').eq('status', 'approved'),
      serviceClient.from('club_memberships').select('club_id, student_user_id, status'),
    ]);

    for (const c of coords || []) {
      coordCountByClub[c.club_id] = (coordCountByClub[c.club_id] || 0) + 1;
    }

    for (const m of memberships || []) {
      if (m.status === 'approved') {
        memberCountByClub[m.club_id] = (memberCountByClub[m.club_id] || 0) + 1;
      }
      if (session && m.student_user_id === session.userId) {
        myStatusByClub[m.club_id] = m.status;
      }
    }
  }

  const upcomingCountByClub: Record<string, number> = {};
  for (const evt of events) {
    if (evt.status === 'upcoming' || evt.status === 'ongoing') {
      upcomingCountByClub[evt.club_id] = (upcomingCountByClub[evt.club_id] || 0) + 1;
    }
  }

  const enrichedClubs: ClubDirectoryItem[] = clubs.map((club) => ({
    ...club,
    memberCount: (memberCountByClub[club.id] || 0) + (coordCountByClub[club.id] || 0),
    coordinatorCount: coordCountByClub[club.id] || 0,
    upcomingEventsCount: upcomingCountByClub[club.id] || 0,
    myStatus: myStatusByClub[club.id] || null,
  }));

  const headerBlock = (
    <div className="mb-8">
      <span className="text-xs font-bold uppercase tracking-widest text-sky-700">
        Campus Communities
      </span>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Clubs Directory</h1>
      <p className="mt-1.5 text-sm text-slate-600">
        Browse verified university clubs, inspect eligibility rules, and request membership.
      </p>
    </div>
  );

  if (session && (session.role === 'student' || session.role === 'coordinator')) {
    const notifications = await getUserNotifications(session.userId);
    const isCoord = session.role === 'coordinator';
    return (
      <AppShell
        brandTitle="ClubPulse"
        brandSubtitle={isCoord ? 'Coordinator' : 'Student Portal'}
        navItems={
          isCoord
            ? [
                { id: 'overview', label: 'Dashboard', href: '/coordinator', icon: 'dashboard' },
                { id: 'clubs', label: 'Clubs Directory', href: '/clubs', icon: 'clubs', active: true },
                { id: 'events', label: 'Events Hub', href: '/events', icon: 'events' },
                { id: 'ledger', label: 'Financial Ledger', href: '/coordinator/transactions', icon: 'transactions' },
              ]
            : [
                { id: 'overview', label: 'My Dashboard', href: '/student', icon: 'dashboard' },
                { id: 'clubs', label: 'Clubs Directory', href: '/clubs', icon: 'clubs', active: true },
                { id: 'events', label: 'Events Hub', href: '/events', icon: 'events' },
                { id: 'my-clubs', label: 'My Clubs', href: '/student?tab=clubs', icon: 'members' },
                { id: 'certs', label: 'Certificates', href: '/student?tab=certificates', icon: 'certificates' },
              ]
        }
        breadcrumbs={[
          { label: isCoord ? 'Coordinator' : 'Student', href: isCoord ? '/coordinator' : '/student' },
          { label: 'Clubs Directory' },
        ]}
        user={{
          name: session.name,
          email: session.email,
          roleLabel: session.role,
          avatarUrl: session.avatarUrl,
          profileHref: isCoord ? '/coordinator?tab=profile' : '/student?tab=profile',
        }}
        notifications={notifications}
        onSignOut={logoutAction}
      >
        {headerBlock}
        <ClubsDirectoryClient clubs={enrichedClubs} />
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900">
      <PublicNavbar session={session} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {headerBlock}
        <ClubsDirectoryClient clubs={enrichedClubs} />
      </main>
    </div>
  );
}
