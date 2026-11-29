/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ClubAnnouncementRow, CoordinatorProfileRow } from '@repo/supabase';
import { EmptyState } from '@repo/ui/empty-state';
import { ArrowLeft, ArrowRight, Calendar, Megaphone, ShieldCheck, Users } from 'lucide-react';
import { createServiceClient, isSupabaseConfigured } from '../../../lib/supabase';
import {
  getCachedEvents,
  getClubBySlugOrId,
  getCurrentSessionContext,
  getUserNotifications,
} from '../../../lib/queries';
import { logoutAction } from '../../actions/auth';
import { AppShell } from '../../components/AppShell';
import { PublicNavbar } from '../../components/PublicNavbar';
import { JoinClubButton } from './JoinClubButton';

export const revalidate = 0;

type AnnouncementWithAuthor = ClubAnnouncementRow & {
  coordinator_profiles: Pick<CoordinatorProfileRow, 'name' | 'occupation'> | null;
};

export default async function ClubDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [club, session] = await Promise.all([
    getClubBySlugOrId(slug),
    getCurrentSessionContext(),
  ]);

  if (!club) {
    notFound();
  }

  const events = await getCachedEvents(club.id);
  const upcomingEvents = events.filter((e) => e.status === 'upcoming' || e.status === 'ongoing');
  const pastEvents = events.filter((e) => e.status === 'past');

  let coordinators: CoordinatorProfileRow[] = [];
  let approvedMemberCount = 0;
  let myMembership: { status: 'pending' | 'approved' | 'rejected'; role: string } | null = null;
  let announcements: AnnouncementWithAuthor[] = [];

  if (isSupabaseConfigured()) {
    const serviceClient = createServiceClient();
    const [{ data: coords }, { count: memCount }, { data: annData }] = await Promise.all([
      serviceClient
        .from('coordinator_profiles')
        .select('*')
        .eq('club_id', club.id)
        .eq('status', 'approved'),
      serviceClient
        .from('club_memberships')
        .select('*', { count: 'exact', head: true })
        .eq('club_id', club.id)
        .eq('status', 'approved'),
      serviceClient
        .from('club_announcements')
        .select('*, coordinator_profiles(name, occupation)')
        .eq('club_id', club.id)
        .order('created_at', { ascending: false })
        .limit(10),
    ]);

    coordinators = coords || [];
    approvedMemberCount = (memCount || 0) + coordinators.length;
    announcements = (annData || []) as unknown as AnnouncementWithAuthor[];

    if (session && session.role === 'student') {
      const { data: mem } = await serviceClient
        .from('club_memberships')
        .select('status, role')
        .eq('club_id', club.id)
        .eq('student_user_id', session.userId)
        .maybeSingle();
      if (mem) myMembership = mem;
    }
  }

  const content = (
    <div className="space-y-8">
      <div>
        <Link
          href="/clubs"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-sky-700 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Clubs Directory
        </Link>
      </div>

      {/* Club Hero Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <img
              src={club.logo_url}
              alt={club.name}
              className="w-20 h-20 rounded-2xl object-cover border border-slate-200 bg-slate-50 shrink-0"
            />
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-sky-50 border border-sky-200 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-sky-800">
                  {club.category || 'General'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-3 py-0.5 text-[11px] font-semibold text-slate-700">
                  <Users className="w-3 h-3 text-sky-700" />
                  {approvedMemberCount} Members
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-3 py-0.5 text-[11px] font-semibold text-slate-700">
                  <Calendar className="w-3 h-3 text-sky-700" />
                  {events.length} Events
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {club.name}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">{club.description}</p>
            </div>
          </div>

          <div className="shrink-0">
            <JoinClubButton
              clubId={club.id}
              clubName={club.name}
              isStudent={session?.role === 'student'}
              isLoggedIn={Boolean(session)}
              membershipStatus={myMembership?.status || null}
              membershipRole={myMembership?.role || null}
            />
          </div>
        </div>

        {/* Eligibility Banner */}
        <div className="mt-6 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-sky-800">
              Membership Eligibility Criteria
            </p>
            <p className="mt-1 text-sm text-slate-700">{club.eligibility_criteria}</p>
          </div>
        </div>
      </div>

      {/* Announcements + Coordinator Team */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-sky-700" />
            Club Announcements
          </h2>
          {announcements.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="w-5 h-5" />}
              title="No announcements yet"
              description="Updates, audition calls, and club notices posted by coordinators will appear here."
            />
          ) : (
            <div className="space-y-3">
              {announcements.map((ann) => (
                <div key={ann.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="text-sm font-bold text-slate-900">{ann.title}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase border ${
                        ann.priority === 'urgent'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : ann.priority === 'important'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-sky-50 text-sky-700 border-sky-200'
                      }`}
                    >
                      {ann.priority}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 whitespace-pre-line">{ann.content}</p>
                  <p className="mt-3 text-[11px] text-slate-400 font-medium">
                    Posted by {ann.coordinator_profiles?.name || 'Coordinator'} (
                    {ann.coordinator_profiles?.occupation?.replace('_', ' ') || 'Lead'}) &bull;{' '}
                    {new Date(ann.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-700" />
            Coordinator Team
          </h2>
          {coordinators.length === 0 ? (
            <EmptyState
              icon={<Users className="w-5 h-5" />}
              title="No approved coordinators yet"
              description="Approved club leads will appear here."
            />
          ) : (
            <div className="space-y-3">
              {coordinators.map((coord) => (
                <div
                  key={coord.user_id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3.5 shadow-2xs"
                >
                  <img
                    src={
                      coord.photo_url ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(coord.name)}&background=0369a1&color=fff`
                    }
                    alt={coord.name}
                    className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{coord.name}</p>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                      {coord.occupation.replace('_', ' ')}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{coord.college}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Club Events */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-sky-700" />
          Upcoming &amp; Ongoing Events ({upcomingEvents.length})
        </h2>
        {upcomingEvents.length === 0 ? (
          <EmptyState
            icon={<Calendar className="w-5 h-5" />}
            title="No upcoming events scheduled"
            description="Check back soon or browse the global Events Hub for campus-wide events."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {upcomingEvents.map((evt) => (
              <Link
                key={evt.id}
                href={`/events/${evt.id}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-sky-300 hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase mb-2">
                    <span className="rounded-full bg-sky-50 text-sky-800 border border-sky-200 px-2.5 py-0.5">
                      {evt.status}
                    </span>
                    <span className="text-slate-500">{evt.mode}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-sky-700 transition">
                    {evt.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">{evt.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-sky-700">
                  <span>{new Date(evt.start_date).toLocaleDateString('en-US')}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {pastEvents.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">Past Events ({pastEvents.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {pastEvents.map((evt) => (
              <Link
                key={evt.id}
                href={`/events/${evt.id}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 opacity-85 hover:opacity-100 transition"
              >
                <span className="inline-block rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 mb-2">
                  Past
                </span>
                <h3 className="text-base font-bold text-slate-900">{evt.title}</h3>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2">{evt.description}</p>
                {evt.highlights_text && (
                  <p className="mt-3 text-xs italic text-sky-800 bg-sky-50 border border-sky-100 rounded-lg p-2.5">
                    &ldquo;{evt.highlights_text}&rdquo;
                  </p>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}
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
              ]
            : [
                { id: 'overview', label: 'My Dashboard', href: '/student', icon: 'dashboard' },
                { id: 'clubs', label: 'Clubs Directory', href: '/clubs', icon: 'clubs', active: true },
                { id: 'events', label: 'Events Hub', href: '/events', icon: 'events' },
                { id: 'my-clubs', label: 'My Clubs', href: '/student?tab=clubs', icon: 'members' },
              ]
        }
        breadcrumbs={[
          { label: 'Clubs', href: '/clubs' },
          { label: club.name },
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
        {content}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900">
      <PublicNavbar session={session} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">{content}</main>
    </div>
  );
}
