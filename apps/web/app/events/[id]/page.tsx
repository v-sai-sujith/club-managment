/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ClubRow, EventRow } from '@repo/supabase';
import { ArrowLeft, Calendar, Clock, ListChecks, MapPin, Trophy, Users } from 'lucide-react';
import { createServiceClient, isSupabaseConfigured } from '../../../lib/supabase';
import { getCurrentSessionContext, getUserNotifications } from '../../../lib/queries';
import { logoutAction } from '../../actions/auth';
import { AppShell } from '../../components/AppShell';
import { PublicNavbar } from '../../components/PublicNavbar';
import { EventDetailActions } from './EventDetailActions';

export const revalidate = 0;

type EventDetail = EventRow & {
  clubs: Pick<ClubRow, 'name' | 'logo_url' | 'slug' | 'category'> | null;
};

export default async function EventDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: eventId } = await params;

  if (!isSupabaseConfigured()) {
    notFound();
  }

  const serviceClient = createServiceClient();
  const [session, { data: eventData }, { count: regCount }] = await Promise.all([
    getCurrentSessionContext(),
    serviceClient.from('events').select('*, clubs(name, logo_url, slug, category)').eq('id', eventId).maybeSingle(),
    serviceClient.from('registrations').select('*', { count: 'exact', head: true }).eq('event_id', eventId),
  ]);

  const event = eventData as unknown as EventDetail | null;
  if (!event) {
    notFound();
  }

  let registration: { id: string; attended: boolean; ticket_code: string | null } | null = null;
  if (session && session.role === 'student') {
    const { data: reg } = await serviceClient
      .from('registrations')
      .select('id, attended, ticket_code')
      .eq('event_id', eventId)
      .eq('student_user_id', session.userId)
      .maybeSingle();
    if (reg) registration = reg;
  }

  const currentRegistered = regCount || 0;
  const capacity = event.capacity || 0;
  const remainingSeats = capacity > 0 ? Math.max(0, capacity - currentRegistered) : null;
  const capacityPct = capacity > 0 ? Math.min(100, Math.round((currentRegistered / capacity) * 100)) : 0;
  const isDeadlinePassed = new Date() > new Date(event.registration_deadline);
  const isFull = capacity > 0 && currentRegistered >= capacity;

  const content = (
    <div className="space-y-6">
      <div>
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-sky-700 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Events Hub
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Main Content */}
        <div className="lg:col-span-8 space-y-6">
          {/* Banner */}
          <div className="w-full h-64 sm:h-80 rounded-3xl overflow-hidden border border-slate-200 bg-white shadow-2xs">
            {event.photo_urls?.[0] ? (
              <img src={event.photo_urls[0]} alt={event.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-sky-50 to-slate-100 flex flex-col items-center justify-center gap-2">
                <Calendar className="w-10 h-10 text-sky-700/60" />
                <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
                  {event.clubs?.name || 'Campus Event'}
                </span>
              </div>
            )}
          </div>

          {/* Title Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs flex flex-col sm:flex-row justify-between items-start gap-6">
            <div className="space-y-3 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-sky-50 border border-sky-200 px-3 py-0.5 text-[11px] font-bold uppercase text-sky-800">
                  {event.mode}
                </span>
                <span className="rounded-full bg-slate-100 border border-slate-200 px-3 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                  {event.status}
                </span>
                {Number(event.registration_fee || 0) > 0 ? (
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-3 py-0.5 text-[11px] font-bold text-amber-800">
                    Fee: ${Number(event.registration_fee).toFixed(2)}
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-0.5 text-[11px] font-bold text-emerald-700">
                    Free Entry
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {event.title}
              </h1>

              <Link
                href={`/clubs/${event.clubs?.slug || event.club_id}`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:underline"
              >
                Hosted by {event.clubs?.name}
              </Link>
            </div>

            {event.clubs?.logo_url && (
              <img
                src={event.clubs.logo_url}
                alt={event.clubs.name}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            )}
          </div>

          {/* Description */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">About This Event</h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
            {event.highlights_text && (
              <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4 text-sm text-slate-800">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-sky-700 mb-1">
                  Highlights
                </span>
                &ldquo;{event.highlights_text}&rdquo;
              </div>
            )}
          </div>

          {/* Venue & Agenda */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs space-y-3">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-sky-700" />
                Venue / Access Link
              </h2>
              <p className="text-sm text-slate-700">
                {event.venue || (event.mode === 'online' ? 'Online Meeting Link shared upon RSVP' : 'Main Campus Auditorium')}
              </p>
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="block text-slate-400 font-semibold">Team Size</span>
                  <span className="font-bold text-slate-900">
                    {event.team_size} {event.team_size > 1 ? 'Members' : 'Individual'}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400 font-semibold">Prize Pool</span>
                  <span className="font-bold text-emerald-700 inline-flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5" /> ${event.prize_pool}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs space-y-3">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-sky-700" />
                Agenda &amp; Schedule
              </h2>
              <p className="text-sm text-slate-700 whitespace-pre-line">
                {event.agenda || 'Registration & Check-in followed by keynote, main session, and Q&A.'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Sticky RSVP Sidebar */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-xs">
                <Calendar className="w-4 h-4 text-sky-700 shrink-0" />
                <div>
                  <span className="block text-slate-400 font-semibold uppercase text-[10px]">Event Dates</span>
                  <span className="font-bold text-slate-900">
                    {new Date(event.start_date).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <Clock className="w-4 h-4 text-sky-700 shrink-0" />
                <div>
                  <span className="block text-slate-400 font-semibold uppercase text-[10px]">
                    RSVP Deadline
                  </span>
                  <span className="font-bold text-slate-900">
                    {new Date(event.registration_deadline).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <Users className="w-4 h-4 text-sky-700 shrink-0" />
                <div>
                  <span className="block text-slate-400 font-semibold uppercase text-[10px]">
                    Registrations
                  </span>
                  <span className="font-bold text-slate-900">
                    {currentRegistered} registered{capacity > 0 ? ` of ${capacity}` : ''}
                  </span>
                </div>
              </div>
            </div>

            {capacity > 0 && remainingSeats !== null && (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-600">Remaining Capacity</span>
                  <span className={remainingSeats === 0 ? 'text-rose-600' : 'text-sky-700'}>
                    {remainingSeats} seats left
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${remainingSeats === 0 ? 'bg-rose-500' : 'bg-sky-700'}`}
                    style={{ width: `${capacityPct}%` }}
                  />
                </div>
              </div>
            )}

            <EventDetailActions
              eventId={event.id}
              eventTitle={event.title}
              eventDescription={event.description}
              startDate={event.start_date}
              endDate={event.end_date}
              location={event.venue}
              clubName={event.clubs?.name}
              isLoggedIn={Boolean(session)}
              isStudent={session?.role === 'student'}
              isRegistered={Boolean(registration)}
              isAttended={Boolean(registration?.attended)}
              ticketCode={registration?.ticket_code || null}
              isDeadlinePassed={isDeadlinePassed}
              isFull={isFull}
            />
          </div>
        </div>
      </div>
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
              ]
            : [
                { id: 'overview', label: 'My Dashboard', href: '/student', icon: 'dashboard' },
                { id: 'clubs', label: 'Clubs Directory', href: '/clubs', icon: 'clubs' },
                { id: 'events', label: 'Events Hub', href: '/events', icon: 'events', active: true },
                { id: 'my-clubs', label: 'My Clubs', href: '/student?tab=clubs', icon: 'members' },
              ]
        }
        breadcrumbs={[
          { label: 'Events', href: '/events' },
          { label: event.title },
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
