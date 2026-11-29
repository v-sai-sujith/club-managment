/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type {
  ClubAnnouncementRow,
  ClubMembershipRow,
  ClubRow,
  EventRow,
  NotificationRow,
  StudentProfileRow,
} from '@repo/supabase';
import { AppShell, type ShellNavItem } from '../components/AppShell';
import { StudentProfileForm } from '../components/StudentProfileForm';
import { QrPassModal } from './components/QrPassModal';
import { CertificateModal } from './components/CertificateModal';
import { cancelRegistrationAction } from '../actions/event';
import { withdrawClubMembershipAction } from '../actions/club';
import { logoutAction } from '../actions/auth';
import { EmptyState } from '@repo/ui/empty-state';
import { downloadEventIcs } from '@repo/ui/export-utils';
import { useToast } from '@repo/ui/toast';
import {
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Megaphone,
  Pin,
  QrCode,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';

export interface StudentRegistrationItem {
  id: string;
  event_id: string;
  ticket_code: string | null;
  attended: boolean;
  checked_in_at: string | null;
  registered_at: string;
  event: (EventRow & {
    clubs: Pick<ClubRow, 'id' | 'name' | 'slug' | 'logo_url' | 'category'> | null;
  }) | null;
}

export interface StudentMembershipItem extends ClubMembershipRow {
  club: Pick<ClubRow, 'id' | 'name' | 'slug' | 'category' | 'logo_url' | 'description'> | null;
}

export interface StudentAnnouncementItem extends ClubAnnouncementRow {
  club: Pick<ClubRow, 'name' | 'slug' | 'logo_url'> | null;
}

interface StudentDashboardClientProps {
  activeTab: string;
  profile: StudentProfileRow;
  userEmail: string;
  registrations: StudentRegistrationItem[];
  memberships: StudentMembershipItem[];
  announcements: StudentAnnouncementItem[];
  recommendedEvents: Array<
    EventRow & { clubs: Pick<ClubRow, 'name' | 'slug' | 'logo_url' | 'category'> | null }
  >;
  notifications: NotificationRow[];
}

export function StudentDashboardClient({
  activeTab,
  profile,
  userEmail,
  registrations,
  memberships,
  announcements,
  recommendedEvents,
  notifications,
}: StudentDashboardClientProps) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();

  const [selectedPass, setSelectedPass] = useState<StudentRegistrationItem | null>(null);
  const [selectedCert, setSelectedCert] = useState<StudentRegistrationItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const validRegs = registrations.filter((r) => r.event !== null);
  const upcomingRegs = validRegs.filter(
    (r) => r.event && (r.event.status === 'upcoming' || r.event.status === 'ongoing')
  );
  const attendedRegs = validRegs.filter((r) => r.attended);
  const approvedMemberships = memberships.filter((m) => m.status === 'approved');
  const pendingMemberships = memberships.filter((m) => m.status === 'pending');

  const navItems: ShellNavItem[] = [
    {
      id: 'events',
      label: 'My Registered Events',
      href: '/student?tab=events',
      icon: 'dashboard',
      badge: upcomingRegs.length || undefined,
      active: activeTab === 'events' || activeTab === 'overview',
    },
    {
      id: 'clubs',
      label: 'My Clubs & Feed',
      href: '/student?tab=clubs',
      icon: 'clubs',
      badge: approvedMemberships.length || undefined,
      active: activeTab === 'clubs',
    },
    {
      id: 'certificates',
      label: 'Attendance & Certificates',
      href: '/student?tab=certificates',
      icon: 'certificates',
      badge: attendedRegs.length || undefined,
      active: activeTab === 'certificates',
    },
    {
      id: 'explore-events',
      label: 'Browse All Events',
      href: '/events',
      icon: 'explore',
    },
    {
      id: 'explore-clubs',
      label: 'Clubs Directory',
      href: '/clubs',
      icon: 'members',
    },
    {
      id: 'profile',
      label: 'Edit Profile',
      href: '/student?tab=profile',
      icon: 'profile',
      active: activeTab === 'profile',
    },
  ];

  const tabTitles: Record<string, string> = {
    overview: 'My Registered Events',
    events: 'My Registered Events',
    clubs: 'My Clubs & Announcements',
    certificates: 'Attendance History & Certificates',
    profile: 'Profile Settings',
  };

  const handleCancelRsvp = async (eventId: string, title: string) => {
    setBusyId(eventId);
    const res = await cancelRegistrationAction(eventId);
    setBusyId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess(`Cancelled RSVP for ${title}.`);
      router.refresh();
    }
  };

  const handleWithdrawClub = async (clubId: string, clubName: string) => {
    setBusyId(clubId);
    const res = await withdrawClubMembershipAction(clubId);
    setBusyId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess(res.message || `Updated membership for ${clubName}.`);
      router.refresh();
    }
  };

  const firstName = profile.name?.trim().split(' ')[0] || 'Student';
  const nextUpcoming = upcomingRegs[0] || null;

  return (
    <AppShell
      brandTitle="ClubPulse"
      brandSubtitle="Student Portal"
      navItems={navItems}
      breadcrumbs={[
        { label: 'Student Portal', href: '/student' },
        { label: tabTitles[activeTab] || 'Dashboard' },
      ]}
      user={{
        name: profile.name,
        email: userEmail,
        roleLabel: profile.usn ? `Student • ${profile.usn}` : 'Student Account',
        avatarUrl: profile.avatar_url,
        profileHref: '/student?tab=profile',
      }}
      notifications={notifications}
      onSignOut={logoutAction}
      headerActions={
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold transition shadow-sm"
        >
          <Compass className="w-3.5 h-3.5" />
          Discover Events
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Welcome Header & Stats */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-bold uppercase tracking-wider mb-2">
                <Sparkles className="w-3 h-3" />
                {profile.college}
                {profile.branch ? ` • ${profile.branch}` : ''}
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                Welcome back, {firstName}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Manage your QR entry passes, club memberships, announcements, and verified certificates.
              </p>
            </div>

            {nextUpcoming?.event && (
              <div className="bg-sky-50 border border-sky-200 rounded-2xl px-4 py-3 flex items-center gap-3.5 shrink-0">
                <div className="w-10 h-10 rounded-xl bg-sky-700 text-white flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                    Next Registered Event
                  </div>
                  <div className="text-sm font-bold text-slate-900 truncate max-w-[220px]">
                    {nextUpcoming.event.title}
                  </div>
                  <div className="text-xs text-slate-600">
                    {new Date(nextUpcoming.event.start_date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-6 pt-5 border-t border-slate-100">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-500">Registered Events</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">{validRegs.length}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-500">Upcoming Passes</div>
              <div className="text-2xl font-extrabold text-sky-700 mt-1">{upcomingRegs.length}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-500">Joined Clubs</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {approvedMemberships.length}
                {pendingMemberships.length > 0 && (
                  <span className="text-xs font-medium text-amber-600 ml-1.5">
                    (+{pendingMemberships.length} pending)
                  </span>
                )}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-500">Certificates Earned</div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-1">{attendedRegs.length}</div>
            </div>
          </div>
        </div>

        {/* TAB: My Registered Events */}
        {(activeTab === 'events' || activeTab === 'overview') && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">My Registered Events &amp; Entry Passes</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Present your QR code at the venue entrance for instant attendance check-in.
                </p>
              </div>
              <Link
                href="/events"
                className="text-xs font-semibold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1"
              >
                Explore all events
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            {validRegs.length === 0 ? (
              <EmptyState
                icon={<Calendar className="w-6 h-6 text-sky-700" />}
                title="No event registrations yet"
                description="Browse upcoming workshops, hackathons, and cultural fests across campus clubs and RSVP in one click."
                action={
                  <Link
                    href="/events"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold transition"
                  >
                    <Compass className="w-4 h-4" />
                    Browse Events Hub
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {validRegs.map((reg) => {
                  const ev = reg.event!;
                  const code = reg.ticket_code || `CP-${reg.id.slice(0, 8).toUpperCase()}`;
                  const clubName = ev.clubs?.name || 'Campus Club';

                  return (
                    <div
                      key={reg.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-sky-300 transition"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                                {clubName}
                              </span>
                              <span
                                className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                                  reg.attended
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : ev.status === 'past'
                                      ? 'bg-slate-100 text-slate-600 border-slate-200'
                                      : 'bg-sky-50 text-sky-700 border-sky-200'
                                }`}
                              >
                                {reg.attended ? 'Checked In' : ev.status === 'past' ? 'Completed' : 'Pass Active'}
                              </span>
                            </div>
                            <Link
                              href={`/events/${ev.id}`}
                              className="text-base font-extrabold text-slate-900 hover:text-sky-700 transition line-clamp-1"
                            >
                              {ev.title}
                            </Link>
                          </div>
                          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 shrink-0">
                            {code}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                            <span>
                              {new Date(ev.start_date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                            <span className="truncate">
                              {ev.venue || (ev.mode === 'online' ? 'Online Event' : 'Campus Venue')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedPass(reg)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold transition"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          QR Entry Pass
                        </button>

                        {reg.attended ? (
                          <button
                            type="button"
                            onClick={() => setSelectedCert(reg)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-semibold transition"
                          >
                            <Award className="w-3.5 h-3.5" />
                            Certificate
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                downloadEventIcs({
                                  id: ev.id,
                                  title: ev.title,
                                  description: ev.description,
                                  startDate: ev.start_date,
                                  endDate: ev.end_date,
                                  location: ev.venue || (ev.mode === 'online' ? 'Online' : 'Campus'),
                                  clubName,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                            >
                              <Calendar className="w-3.5 h-3.5 text-sky-700" />
                              .ics
                            </button>

                            {ev.status !== 'past' && (
                              <button
                                type="button"
                                disabled={busyId === ev.id}
                                onClick={() => handleCancelRsvp(ev.id, ev.title)}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition ml-auto disabled:opacity-60"
                              >
                                {busyId === ev.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                                Cancel RSVP
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Recommended Upcoming Events */}
            {recommendedEvents.length > 0 && (
              <div className="pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-extrabold text-slate-900">Recommended Campus Events</h3>
                  <Link href="/events" className="text-xs font-semibold text-sky-700 hover:underline">
                    See all
                  </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {recommendedEvents.map((ev) => (
                    <Link
                      key={ev.id}
                      href={`/events/${ev.id}`}
                      className="bg-white border border-slate-200 hover:border-sky-300 rounded-2xl p-4 shadow-sm transition flex flex-col justify-between gap-2"
                    >
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                          {ev.clubs?.name || 'Club Event'}
                        </span>
                        <h4 className="font-bold text-slate-900 text-sm mt-1 line-clamp-1">{ev.title}</h4>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{ev.description}</p>
                      </div>
                      <div className="text-xs font-medium text-slate-600 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <span>
                          {new Date(ev.start_date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                        <span className="text-sky-700 font-semibold">View &amp; RSVP →</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: My Clubs & Announcements */}
        {activeTab === 'clubs' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">My Club Memberships</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Clubs you belong to or have requested to join.
                  </p>
                </div>
                <Link
                  href="/clubs"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 hover:bg-sky-100 text-xs font-semibold transition"
                >
                  <Users className="w-3.5 h-3.5" />
                  Find More Clubs
                </Link>
              </div>

              {memberships.length === 0 ? (
                <EmptyState
                  icon={<Building2 className="w-6 h-6 text-sky-700" />}
                  title="You haven't joined any clubs yet"
                  description="Explore student clubs by category and submit a membership request to receive member announcements."
                  action={
                    <Link
                      href="/clubs"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold transition"
                    >
                      Explore Clubs Directory
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {memberships.map((m) => {
                    if (!m.club) return null;
                    const slugOrId = m.club.slug || m.club.id;
                    return (
                      <div
                        key={m.id}
                        className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          {m.club.logo_url ? (
                            <img
                              src={m.club.logo_url}
                              alt={m.club.name}
                              className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 font-bold text-lg flex items-center justify-center shrink-0">
                              {m.club.name[0]?.toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/clubs/${slugOrId}`}
                                className="font-bold text-slate-900 hover:text-sky-700 truncate"
                              >
                                {m.club.name}
                              </Link>
                              <span
                                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                                  m.status === 'approved'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : m.status === 'pending'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                                      : 'bg-red-50 text-red-700 border-red-200'
                                }`}
                              >
                                {m.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5 capitalize">
                              Role: <span className="font-semibold text-slate-700">{m.role.replace(/_/g, ' ')}</span>
                              {m.club.category ? ` • ${m.club.category}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            href={`/clubs/${slugOrId}`}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                          >
                            Club Page
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === m.club.id}
                            onClick={() => handleWithdrawClub(m.club!.id, m.club!.name)}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-red-200 hover:bg-red-50 text-xs font-semibold text-slate-600 hover:text-red-700 transition disabled:opacity-50"
                          >
                            {m.status === 'approved' ? 'Leave' : 'Withdraw'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Announcements Feed */}
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Member Announcements</h2>
                <p className="text-xs text-slate-500 mt-0.5">Updates posted by your club coordinators.</p>
              </div>

              {announcements.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
                  <Megaphone className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                  No announcements from your clubs yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {announcements.map((a) => (
                    <div key={a.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full">
                          {a.club?.name || 'Club'}
                        </span>
                        {a.priority !== 'normal' && (
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${
                              a.priority === 'urgent'
                                ? 'text-red-700 bg-red-50 border-red-200'
                                : 'text-amber-700 bg-amber-50 border-amber-200'
                            }`}
                          >
                            <Pin className="w-3 h-3" />
                            {a.priority}
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-slate-900">{a.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{a.content}</p>
                      <div className="text-[11px] text-slate-400">
                        {new Date(a.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: Attendance History & Certificates */}
        {activeTab === 'certificates' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Attendance History &amp; Participation Certificates</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Every event checked in by a coordinator unlocks a verifiable digital certificate.
              </p>
            </div>

            {validRegs.length === 0 ? (
              <EmptyState
                icon={<Award className="w-6 h-6 text-sky-700" />}
                title="No attendance history yet"
                description="Register and check in at campus events to unlock your verified certificates."
              />
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-5">Event &amp; Club</th>
                        <th className="py-3.5 px-5">Pass Code</th>
                        <th className="py-3.5 px-5">Event Date</th>
                        <th className="py-3.5 px-5">Attendance Status</th>
                        <th className="py-3.5 px-5 text-right">Certificate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {validRegs.map((reg) => {
                        const ev = reg.event!;
                        const code = reg.ticket_code || `CP-${reg.id.slice(0, 8).toUpperCase()}`;
                        return (
                          <tr key={reg.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-4 px-5">
                              <div className="font-bold text-slate-900">{ev.title}</div>
                              <div className="text-xs text-slate-500">{ev.clubs?.name || 'Campus Club'}</div>
                            </td>
                            <td className="py-4 px-5 font-mono text-xs font-semibold text-slate-700">{code}</td>
                            <td className="py-4 px-5 text-xs text-slate-600">
                              {new Date(ev.start_date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </td>
                            <td className="py-4 px-5">
                              {reg.attended ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Checked In
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold">
                                  Pending Check-in
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-5 text-right">
                              {reg.attended ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedCert(reg)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold transition"
                                >
                                  <Award className="w-3.5 h-3.5" />
                                  Download Certificate
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setSelectedPass(reg)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                                >
                                  <QrCode className="w-3.5 h-3.5 text-sky-700" />
                                  Show Pass
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: Edit Profile */}
        {activeTab === 'profile' && (
          <StudentProfileForm
            initialProfile={{
              name: profile.name,
              college: profile.college,
              year: profile.year,
              phone: profile.phone,
              usn: profile.usn,
              branch: profile.branch,
              semester: profile.semester,
              avatar_url: profile.avatar_url,
            }}
          />
        )}
      </div>

      {/* QR Pass Modal */}
      {selectedPass && selectedPass.event && (
        <QrPassModal
          open={Boolean(selectedPass)}
          onClose={() => setSelectedPass(null)}
          eventId={selectedPass.event.id}
          ticketCode={selectedPass.ticket_code || `CP-${selectedPass.id.slice(0, 8).toUpperCase()}`}
          eventTitle={selectedPass.event.title}
          eventDescription={selectedPass.event.description}
          clubName={selectedPass.event.clubs?.name || 'Campus Club'}
          startDate={selectedPass.event.start_date}
          endDate={selectedPass.event.end_date}
          venue={selectedPass.event.venue}
          mode={selectedPass.event.mode}
          studentName={profile.name}
          usn={profile.usn}
          attended={selectedPass.attended}
        />
      )}

      {/* Participation Certificate Modal */}
      {selectedCert && selectedCert.event && (
        <CertificateModal
          open={Boolean(selectedCert)}
          onClose={() => setSelectedCert(null)}
          studentName={profile.name}
          usn={profile.usn}
          college={profile.college}
          eventTitle={selectedCert.event.title}
          clubName={selectedCert.event.clubs?.name || 'Campus Club'}
          eventDate={selectedCert.event.start_date}
          ticketCode={selectedCert.ticket_code || `CP-${selectedCert.id.slice(0, 8).toUpperCase()}`}
          checkedInAt={selectedCert.checked_in_at}
        />
      )}
    </AppShell>
  );
}
