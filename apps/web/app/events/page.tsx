import { createServiceClient, isSupabaseConfigured } from '../../lib/supabase';
import {
  getCachedClubs,
  getCachedEvents,
  getCurrentSessionContext,
  getEventRegistrationCounts,
  getUserNotifications,
} from '../../lib/queries';
import { logoutAction } from '../actions/auth';
import { AppShell } from '../components/AppShell';
import { PublicNavbar } from '../components/PublicNavbar';
import { EventsHubClient } from './EventsHubClient';

export const revalidate = 0;

export default async function EventsHubPage() {
  const [session, clubs, events, regCounts] = await Promise.all([
    getCurrentSessionContext(),
    getCachedClubs(false),
    getCachedEvents(),
    getEventRegistrationCounts(),
  ]);

  let registeredEventIds: string[] = [];
  if (session && session.role === 'student' && isSupabaseConfigured()) {
    const serviceClient = createServiceClient();
    const { data: regs } = await serviceClient
      .from('registrations')
      .select('event_id')
      .eq('student_user_id', session.userId);
    registeredEventIds = (regs || []).map((r) => r.event_id);
  }

  const headerBlock = (
    <div className="mb-8">
      <span className="text-xs font-bold uppercase tracking-widest text-sky-700">
        Campus Calendar
      </span>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Events Hub</h1>
      <p className="mt-1.5 text-sm text-slate-600">
        Discover workshops, hackathons, and competitions, check seat capacity, and RSVP in one click.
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
                { id: 'clubs', label: 'Clubs Directory', href: '/clubs', icon: 'clubs' },
                { id: 'events', label: 'Events Hub', href: '/events', icon: 'events', active: true },
                { id: 'ledger', label: 'Financial Ledger', href: '/coordinator/transactions', icon: 'transactions' },
              ]
            : [
                { id: 'overview', label: 'My Dashboard', href: '/student', icon: 'dashboard' },
                { id: 'clubs', label: 'Clubs Directory', href: '/clubs', icon: 'clubs' },
                { id: 'events', label: 'Events Hub', href: '/events', icon: 'events', active: true },
                { id: 'my-clubs', label: 'My Clubs', href: '/student?tab=clubs', icon: 'members' },
                { id: 'certs', label: 'Certificates', href: '/student?tab=certificates', icon: 'certificates' },
              ]
        }
        breadcrumbs={[
          { label: isCoord ? 'Coordinator' : 'Student', href: isCoord ? '/coordinator' : '/student' },
          { label: 'Events Hub' },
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
        <EventsHubClient
          events={events}
          clubs={clubs}
          regCounts={regCounts}
          registeredEventIds={registeredEventIds}
        />
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900">
      <PublicNavbar session={session} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {headerBlock}
        <EventsHubClient
          events={events}
          clubs={clubs}
          regCounts={regCounts}
          registeredEventIds={registeredEventIds}
        />
      </main>
    </div>
  );
}
