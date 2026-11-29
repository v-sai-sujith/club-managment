/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type {
  ClubAnnouncementRow,
  ClubMembershipRow,
  ClubRow,
  CoordinatorProfileRow,
  EventRow,
  NotificationRow,
  TransactionRow,
} from '@repo/supabase';
import { AppShell, type ShellNavItem } from '../components/AppShell';
import { CoordinatorProfileForm } from '../components/CoordinatorProfileForm';
import { QrScannerModal } from './components/QrScannerModal';
import { logoutAction } from '../actions/auth';
import {
  createEventAction,
  deleteEventAction,
  toggleAttendanceAction,
  updateEventAction,
} from '../actions/coordinator';
import {
  deleteAnnouncementAction,
  postAnnouncementAction,
  reviewMembershipRequestAction,
  updateMemberRoleAction,
} from '../actions/club';
import { EmptyState } from '@repo/ui/empty-state';
import { exportToCsv } from '@repo/ui/export-utils';
import { useToast } from '@repo/ui/toast';
import {
  Activity,
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Edit3,
  ExternalLink,
  Loader2,
  MapPin,
  Megaphone,
  Plus,
  QrCode,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type {
  CoordinatorMembershipItem,
  CoordinatorRegistrationItem,
} from './page';

interface CoordinatorDashboardClientProps {
  activeTab: string;
  coordinator: CoordinatorProfileRow;
  userEmail: string;
  club: ClubRow | null;
  events: EventRow[];
  registrations: CoordinatorRegistrationItem[];
  memberships: CoordinatorMembershipItem[];
  announcements: ClubAnnouncementRow[];
  transactions: TransactionRow[];
  notifications: NotificationRow[];
}

function toLocalDateTimeInput(isoString?: string | null): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '';
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

function formatCountdown(startIso: string, endIso: string): string {
  const now = Date.now();
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (now > end) return 'Ended';
  if (now >= start && now <= end) return 'Live Now';
  const diffHours = Math.round((start - now) / (1000 * 60 * 60));
  if (diffHours < 24) return `Starts in ${Math.max(1, diffHours)}h`;
  const diffDays = Math.ceil(diffHours / 24);
  return `Starts in ${diffDays}d`;
}

export function CoordinatorDashboardClient({
  activeTab,
  coordinator,
  userEmail,
  club,
  events,
  registrations,
  memberships,
  announcements,
  transactions,
  notifications,
}: CoordinatorDashboardClientProps) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();

  const canManageEvents =
    coordinator.occupation === 'president' || coordinator.occupation === 'vice_president';

  const [scannerOpen, setScannerOpen] = useState(false);
  const [selectedEventFilter, setSelectedEventFilter] = useState<string>('all');
  const [participantSearch, setParticipantSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventRow | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [eventSubmitting, setEventSubmitting] = useState(false);
  const [eventError, setEventError] = useState('');
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    venue: '',
    capacity: '',
    teamSize: '1',
    registrationFee: '0',
    prizePool: '0',
    mode: 'offline' as 'online' | 'offline',
    status: 'upcoming' as 'upcoming' | 'ongoing' | 'past',
    startDate: '',
    endDate: '',
    registrationDeadline: '',
    agenda: '',
    highlightsText: '',
    photoUrl: '',
  });

  const [memberSearch, setMemberSearch] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annPriority, setAnnPriority] = useState<'normal' | 'important' | 'urgent'>('normal');
  const [annContent, setAnnContent] = useState('');
  const [annPosting, setAnnPosting] = useState(false);

  const attendedCount = registrations.filter((r) => r.attended).length;
  const checkInRate =
    registrations.length > 0 ? Math.round((attendedCount / registrations.length) * 100) : 0;

  const { totalIncome, totalExpense, netBalance } = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.type === 'income') income += Number(tx.amount);
      else expense += Number(tx.amount);
    }
    return { totalIncome: income, totalExpense: expense, netBalance: income - expense };
  }, [transactions]);

  const upcomingEvents = useMemo(
    () => events.filter((e) => e.status === 'upcoming' || e.status === 'ongoing'),
    [events]
  );

  const pendingMembers = useMemo(
    () => memberships.filter((m) => m.status === 'pending'),
    [memberships]
  );
  const approvedMembers = useMemo(
    () => memberships.filter((m) => m.status === 'approved'),
    [memberships]
  );

  const regCountByEvent = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of registrations) {
      map[r.event_id] = (map[r.event_id] || 0) + 1;
    }
    return map;
  }, [registrations]);

  const activityFeed = useMemo(() => {
    const items: Array<{ id: string; title: string; subtitle: string; time: string; kind: 'reg' | 'member' | 'tx' }> = [];
    for (const r of registrations.slice(0, 5)) {
      items.push({
        id: `reg-${r.id}`,
        title: `${r.student?.name || 'A student'} registered for ${r.event_title}`,
        subtitle: r.attended ? `Checked in • ${r.ticket_code || ''}` : `Pass: ${r.ticket_code || 'Issued'}`,
        time: r.registered_at,
        kind: 'reg',
      });
    }
    for (const m of pendingMembers.slice(0, 4)) {
      items.push({
        id: `mem-${m.id}`,
        title: `${m.student?.name || 'Student'} requested to join ${club?.name || 'club'}`,
        subtitle: m.note || 'Pending coordinator review',
        time: m.joined_at,
        kind: 'member',
      });
    }
    for (const tx of transactions.slice(0, 4)) {
      items.push({
        id: `tx-${tx.id}`,
        title: `${tx.type === 'income' ? '+' : '-'}$${Number(tx.amount).toFixed(2)} • ${tx.description}`,
        subtitle: `Category: ${tx.category || 'General'}`,
        time: tx.date,
        kind: 'tx',
      });
    }
    return items
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 8);
  }, [registrations, pendingMembers, transactions, club?.name]);

  const filteredRegistrations = useMemo(() => {
    const q = participantSearch.trim().toLowerCase();
    return registrations.filter((r) => {
      if (selectedEventFilter !== 'all' && r.event_id !== selectedEventFilter) return false;
      if (!q) return true;
      const hay = `${r.student?.name || ''} ${r.student_email} ${r.student?.usn || ''} ${r.ticket_code || ''} ${r.event_title}`.toLowerCase();
      return hay.includes(q);
    });
  }, [registrations, selectedEventFilter, participantSearch]);

  const filteredApprovedMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return approvedMembers.filter((m) => {
      if (!q) return true;
      const hay = `${m.student?.name || ''} ${m.student_email} ${m.student?.usn || ''} ${m.student?.branch || ''} ${m.role}`.toLowerCase();
      return hay.includes(q);
    });
  }, [approvedMembers, memberSearch]);

  const navItems: ShellNavItem[] = [
    {
      id: 'overview',
      label: 'Overview',
      href: '/coordinator?tab=overview',
      icon: 'dashboard',
      active: activeTab === 'overview',
    },
    {
      id: 'events',
      label: 'Events Management',
      href: '/coordinator?tab=events',
      icon: 'events',
      badge: events.length || undefined,
      active: activeTab === 'events',
    },
    {
      id: 'attendance',
      label: 'Participants & Check-In',
      href: '/coordinator?tab=attendance',
      icon: 'registrations',
      badge: registrations.length || undefined,
      active: activeTab === 'attendance',
    },
    {
      id: 'members',
      label: 'Members & Requests',
      href: '/coordinator?tab=members',
      icon: 'members',
      badge: pendingMembers.length || undefined,
      active: activeTab === 'members',
    },
    {
      id: 'announcements',
      label: 'Announcements',
      href: '/coordinator?tab=announcements',
      icon: 'announcements',
      badge: announcements.length || undefined,
      active: activeTab === 'announcements',
    },
    {
      id: 'transactions',
      label: 'Financial Ledger',
      href: '/coordinator/transactions',
      icon: 'transactions',
    },
    {
      id: 'profile',
      label: 'Coordinator Profile',
      href: '/coordinator?tab=profile',
      icon: 'profile',
      active: activeTab === 'profile',
    },
  ];

  const tabTitles: Record<string, string> = {
    overview: 'Overview',
    events: 'Events Management',
    attendance: 'Participants & Check-In',
    members: 'Members & Join Requests',
    announcements: 'Club Announcements',
    profile: 'Profile Settings',
  };

  const openCreateEventModal = () => {
    setEditingEvent(null);
    setBannerFile(null);
    setBannerPreview('');
    setEventError('');
    setEventForm({
      title: '',
      description: '',
      venue: '',
      capacity: '',
      teamSize: '1',
      registrationFee: '0',
      prizePool: '0',
      mode: 'offline',
      status: 'upcoming',
      startDate: '',
      endDate: '',
      registrationDeadline: '',
      agenda: '',
      highlightsText: '',
      photoUrl: '',
    });
    setEventModalOpen(true);
  };

  const openEditEventModal = (evt: EventRow) => {
    setEditingEvent(evt);
    setBannerFile(null);
    setBannerPreview(evt.photo_urls?.[0] || '');
    setEventError('');
    setEventForm({
      title: evt.title,
      description: evt.description,
      venue: evt.venue || '',
      capacity: evt.capacity ? String(evt.capacity) : '',
      teamSize: String(evt.team_size || 1),
      registrationFee: String(evt.registration_fee || 0),
      prizePool: String(evt.prize_pool || 0),
      mode: evt.mode,
      status: evt.status,
      startDate: toLocalDateTimeInput(evt.start_date),
      endDate: toLocalDateTimeInput(evt.end_date),
      registrationDeadline: toLocalDateTimeInput(evt.registration_deadline),
      agenda: evt.agenda || '',
      highlightsText: evt.highlights_text || '',
      photoUrl: evt.photo_urls?.[0] || '',
    });
    setEventModalOpen(true);
  };

  const handleEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEventError('');

    if (
      !eventForm.startDate ||
      !eventForm.endDate ||
      !eventForm.registrationDeadline ||
      isNaN(Date.parse(eventForm.startDate)) ||
      isNaN(Date.parse(eventForm.endDate))
    ) {
      setEventError('Please provide valid start, end, and registration deadline dates.');
      return;
    }

    if (new Date(eventForm.endDate) < new Date(eventForm.startDate)) {
      setEventError('End date cannot be earlier than start date.');
      return;
    }

    setEventSubmitting(true);
    const fd = new FormData();
    fd.set('title', eventForm.title);
    fd.set('description', eventForm.description);
    fd.set('venue', eventForm.venue);
    fd.set('capacity', eventForm.capacity);
    fd.set('teamSize', eventForm.teamSize);
    fd.set('registrationFee', eventForm.registrationFee);
    fd.set('prizePool', eventForm.prizePool);
    fd.set('mode', eventForm.mode);
    fd.set('status', eventForm.status);
    fd.set('startDate', new Date(eventForm.startDate).toISOString());
    fd.set('endDate', new Date(eventForm.endDate).toISOString());
    fd.set('registrationDeadline', new Date(eventForm.registrationDeadline).toISOString());
    fd.set('agenda', eventForm.agenda);
    fd.set('highlightsText', eventForm.highlightsText);
    fd.set('photoUrl', eventForm.photoUrl);
    if (bannerFile) fd.set('bannerFile', bannerFile);

    const res = editingEvent
      ? await updateEventAction(editingEvent.id, fd)
      : await createEventAction(fd);

    setEventSubmitting(false);

    if (res?.error) {
      setEventError(res.error);
      showError(res.error);
    } else {
      showSuccess(editingEvent ? 'Event updated successfully!' : 'Event published successfully!');
      setEventModalOpen(false);
      router.refresh();
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    setBusyId(eventId);
    const res = await deleteEventAction(eventId);
    setBusyId(null);
    setConfirmDeleteId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess('Event deleted.');
      router.refresh();
    }
  };

  const handleToggleAttendance = async (regId: string, nextAttended: boolean) => {
    setBusyId(regId);
    const res = await toggleAttendanceAction(regId, nextAttended);
    setBusyId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess(nextAttended ? 'Student checked in.' : 'Check-in reverted.');
      router.refresh();
    }
  };

  const handleExportParticipants = () => {
    const headers = [
      'Student Name',
      'Email',
      'USN',
      'Branch',
      'Year',
      'Phone',
      'Event',
      'Ticket Code',
      'Checked In',
      'Checked In At',
      'Registered At',
    ];
    const rows = filteredRegistrations.map((r) => [
      r.student?.name || '',
      r.student_email || '',
      r.student?.usn || '',
      r.student?.branch || '',
      r.student?.year || '',
      r.student?.phone || '',
      r.event_title,
      r.ticket_code || '',
      r.attended ? 'Yes' : 'No',
      r.checked_in_at || '',
      r.registered_at,
    ]);
    exportToCsv(`${club?.slug || 'club'}-participants.csv`, headers, rows);
    showSuccess('Participants CSV exported.');
  };

  const handleReviewMember = async (membershipId: string, decision: 'approved' | 'rejected') => {
    setBusyId(membershipId);
    const res = await reviewMembershipRequestAction(membershipId, decision);
    setBusyId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess(decision === 'approved' ? 'Student added to club!' : 'Membership request declined.');
      router.refresh();
    }
  };

  const handleRoleChange = async (membershipId: string, role: ClubMembershipRow['role']) => {
    setBusyId(membershipId);
    const res = await updateMemberRoleAction(membershipId, role);
    setBusyId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess(`Member role updated to ${role}.`);
      router.refresh();
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnnPosting(true);
    const fd = new FormData();
    fd.set('title', annTitle);
    fd.set('priority', annPriority);
    fd.set('content', annContent);
    const res = await postAnnouncementAction(fd);
    setAnnPosting(false);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess('Announcement published and members notified!');
      setAnnTitle('');
      setAnnContent('');
      setAnnPriority('normal');
      router.refresh();
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    setBusyId(id);
    const res = await deleteAnnouncementAction(id);
    setBusyId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess('Announcement deleted.');
      router.refresh();
    }
  };

  return (
    <AppShell
      brandTitle="ClubPulse"
      brandSubtitle="Coordinator Portal"
      navItems={navItems}
      breadcrumbs={[
        { label: club?.name || 'Club Portal', href: '/coordinator' },
        { label: tabTitles[activeTab] || 'Overview' },
      ]}
      user={{
        name: coordinator.name,
        email: userEmail,
        roleLabel: `${coordinator.occupation.replace(/_/g, ' ')} • ${club?.name || 'Club'}`,
        avatarUrl: coordinator.photo_url,
        profileHref: '/coordinator?tab=profile',
      }}
      notifications={notifications}
      onSignOut={logoutAction}
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
          >
            <QrCode className="w-3.5 h-3.5 text-sky-700" />
            <span className="hidden sm:inline">QR Check-In</span>
          </button>
          {canManageEvents && (
            <button
              type="button"
              onClick={openCreateEventModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold transition shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              New Event
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        {/* Club Banner Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {club?.logo_url ? (
              <img
                src={club.logo_url}
                alt={club.name}
                className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 font-extrabold text-xl flex items-center justify-center shrink-0">
                {(club?.name || 'C')[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {club?.name || 'Club Workspace'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-sky-50 text-sky-700 border border-sky-200">
                  {coordinator.occupation.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {club?.category || 'Campus Organization'} &bull; {approvedMembers.length} active members
              </p>
            </div>
          </div>

          {club && (
            <Link
              href={`/clubs/${club.slug || club.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition self-start md:self-auto"
            >
              Public Club Page
              <ExternalLink className="w-3.5 h-3.5 text-sky-700" />
            </Link>
          )}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Total Events</span>
                  <Calendar className="w-4 h-4 text-sky-700" />
                </div>
                <div className="text-2xl font-extrabold text-slate-900 mt-2">{events.length}</div>
                <div className="text-xs text-slate-500 mt-1">{upcomingEvents.length} upcoming/live</div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Total Registrations</span>
                  <Users className="w-4 h-4 text-sky-700" />
                </div>
                <div className="text-2xl font-extrabold text-slate-900 mt-2">{registrations.length}</div>
                <div className="text-xs text-slate-500 mt-1">{attendedCount} verified check-ins</div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Check-In Rate</span>
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-2">{checkInRate}%</div>
                <div className="text-xs text-slate-500 mt-1">Across all club events</div>
              </div>

              <Link
                href="/coordinator/transactions"
                className="bg-white border border-slate-200 hover:border-sky-300 rounded-2xl p-5 shadow-sm transition group"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Budget Balance</span>
                  <Wallet className="w-4 h-4 text-sky-700" />
                </div>
                <div
                  className={`text-2xl font-extrabold mt-2 ${
                    netBalance >= 0 ? 'text-sky-700' : 'text-red-600'
                  }`}
                >
                  ${netBalance.toFixed(2)}
                </div>
                <div className="text-xs text-slate-500 mt-1 group-hover:text-sky-700">
                  +${totalIncome.toFixed(0)} in / -${totalExpense.toFixed(0)} out &rarr;
                </div>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">Upcoming Event Countdowns</h2>
                    <p className="text-xs text-slate-500">Live seat utilization and check-in readiness</p>
                  </div>
                  <Link href="/coordinator?tab=events" className="text-xs font-semibold text-sky-700 hover:underline">
                    Manage all &rarr;
                  </Link>
                </div>

                {upcomingEvents.length === 0 ? (
                  <EmptyState
                    icon={<Calendar className="w-5 h-5 text-sky-700" />}
                    title="No upcoming events"
                    description="Create a new workshop or campus competition to start accepting student RSVPs."
                  />
                ) : (
                  <div className="space-y-3.5">
                    {upcomingEvents.slice(0, 4).map((evt) => {
                      const count = regCountByEvent[evt.id] || 0;
                      const cap = evt.capacity || 0;
                      const pct = cap > 0 ? Math.min(100, Math.round((count / cap) * 100)) : 0;
                      return (
                        <div
                          key={evt.id}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[11px] font-bold">
                                <Clock className="w-3 h-3" />
                                {formatCountdown(evt.start_date, evt.end_date)}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500 uppercase">
                                {evt.mode}
                              </span>
                            </div>
                            <h3 className="font-bold text-slate-900 text-sm truncate">{evt.title}</h3>
                            <p className="text-xs text-slate-500">
                              {new Date(evt.start_date).toLocaleString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                              {evt.venue ? ` • ${evt.venue}` : ''}
                            </p>
                            {cap > 0 && (
                              <div className="pt-1 max-w-xs">
                                <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                                  <span>{count} / {cap} registered</span>
                                  <span className="font-bold text-sky-700">{pct}%</span>
                                </div>
                                <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                                  <div className="h-full bg-sky-700 rounded-full" style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setScannerOpen(true)}
                              className="px-3 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold transition"
                            >
                              Scan QR
                            </button>
                            <Link
                              href="/coordinator?tab=attendance"
                              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                            >
                              Roster ({count})
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-slate-900">Recent Activity</h2>
                  <Activity className="w-4 h-4 text-sky-700" />
                </div>

                {activityFeed.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No recent club activity yet.</p>
                ) : (
                  <div className="space-y-3">
                    {activityFeed.map((item) => (
                      <div key={item.id} className="flex items-start gap-3 pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            item.kind === 'member'
                              ? 'bg-amber-50 text-amber-700'
                              : item.kind === 'tx'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-sky-50 text-sky-700'
                          }`}
                        >
                          {item.kind === 'member' ? (
                            <UserPlus className="w-3.5 h-3.5" />
                          ) : item.kind === 'tx' ? (
                            <DollarSign className="w-3.5 h-3.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 leading-snug">{item.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">{item.subtitle}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* EVENTS TAB */}
        {activeTab === 'events' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Club Events Management</h2>
                <p className="text-xs text-slate-500">
                  {canManageEvents
                    ? 'Create, update, and manage capacity, cover banners, and agendas.'
                    : 'Only club Presidents and Vice Presidents can create or edit events.'}
                </p>
              </div>
              {canManageEvents && (
                <button
                  type="button"
                  onClick={openCreateEventModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  Create Event
                </button>
              )}
            </div>

            {events.length === 0 ? (
              <EmptyState
                icon={<Calendar className="w-6 h-6 text-sky-700" />}
                title="No club events created yet"
                description="Publish your club's first workshop, seminar, or competition."
                action={
                  canManageEvents ? (
                    <button
                      type="button"
                      onClick={openCreateEventModal}
                      className="px-4 py-2 rounded-xl bg-sky-700 text-white text-xs font-bold hover:bg-sky-800 transition"
                    >
                      Create First Event
                    </button>
                  ) : undefined
                }
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {events.map((evt) => {
                  const count = regCountByEvent[evt.id] || 0;
                  return (
                    <div
                      key={evt.id}
                      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        {evt.photo_urls?.[0] && (
                          <img
                            src={evt.photo_urls[0]}
                            alt={evt.title}
                            className="h-40 w-full object-cover border-b border-slate-100"
                          />
                        )}
                        <div className="p-5 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                                evt.status === 'ongoing'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : evt.status === 'upcoming'
                                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {evt.status}
                            </span>
                            <span className="text-xs font-semibold text-slate-500 uppercase">
                              {evt.mode} &bull; {count}
                              {evt.capacity ? ` / ${evt.capacity}` : ''} seats
                            </span>
                          </div>

                          <h3 className="text-base font-extrabold text-slate-900">{evt.title}</h3>
                          <p className="text-xs text-slate-600 line-clamp-2">{evt.description}</p>

                          <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 pt-1">
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-sky-700" />
                              <span>
                                {new Date(evt.start_date).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-sky-700" />
                              <span className="truncate">{evt.venue || evt.mode}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/events/${evt.id}`}
                          className="text-xs font-semibold text-sky-700 hover:underline inline-flex items-center gap-1"
                        >
                          Public View
                          <ExternalLink className="w-3 h-3" />
                        </Link>

                        {canManageEvents && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditEventModal(evt)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 transition"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-sky-700" />
                              Edit
                            </button>

                            {confirmDeleteId === evt.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={busyId === evt.id}
                                  onClick={() => handleDeleteEvent(evt.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-xs font-semibold"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(evt.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ATTENDANCE & PARTICIPANTS TAB */}
        {activeTab === 'attendance' && (
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={participantSearch}
                    onChange={(e) => setParticipantSearch(e.target.value)}
                    placeholder="Search student name, email, USN, or pass code..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <select
                  value={selectedEventFilter}
                  onChange={(e) => setSelectedEventFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:border-sky-600 focus:outline-none"
                >
                  <option value="all">All Club Events ({registrations.length})</option>
                  {events.map((evt) => (
                    <option key={evt.id} value={evt.id}>
                      {evt.title} ({regCountByEvent[evt.id] || 0})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition"
                >
                  <QrCode className="w-4 h-4" />
                  QR Ticket Scanner
                </button>
                <button
                  type="button"
                  onClick={handleExportParticipants}
                  disabled={filteredRegistrations.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition disabled:opacity-50"
                >
                  <Download className="w-4 h-4 text-sky-700" />
                  Export CSV
                </button>
              </div>
            </div>

            {filteredRegistrations.length === 0 ? (
              <EmptyState
                icon={<Users className="w-6 h-6 text-sky-700" />}
                title="No matching participants found"
                description="Registered students will appear here with scannable pass codes and check-in controls."
              />
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-5">Student</th>
                        <th className="py-3.5 px-5">Event</th>
                        <th className="py-3.5 px-5">Pass Code</th>
                        <th className="py-3.5 px-5">Check-In Status</th>
                        <th className="py-3.5 px-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRegistrations.map((reg) => (
                        <tr key={reg.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-3.5 px-5">
                            <div className="font-bold text-slate-900">{reg.student?.name || 'Student'}</div>
                            <div className="text-xs text-slate-500">
                              {reg.student_email}
                              {reg.student?.usn ? ` • ${reg.student.usn}` : ''}
                              {reg.student?.branch ? ` • ${reg.student.branch}` : ''}
                            </div>
                          </td>
                          <td className="py-3.5 px-5 text-xs font-semibold text-slate-800">{reg.event_title}</td>
                          <td className="py-3.5 px-5 font-mono text-xs font-bold text-sky-700">
                            {reg.ticket_code || '—'}
                          </td>
                          <td className="py-3.5 px-5">
                            {reg.attended ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Attended
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold">
                                Registered
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              type="button"
                              disabled={busyId === reg.id}
                              onClick={() => handleToggleAttendance(reg.id, !reg.attended)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition disabled:opacity-60 ${
                                reg.attended
                                  ? 'border border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                                  : 'bg-sky-700 hover:bg-sky-800 text-white'
                              }`}
                            >
                              {busyId === reg.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : reg.attended ? (
                                'Undo Check-In'
                              ) : (
                                'Mark Attended'
                              )}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MEMBERS & REQUESTS TAB */}
        {activeTab === 'members' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Pending Club Join Requests ({pendingMembers.length})
                  </h2>
                  <p className="text-xs text-slate-500">Approve students requesting membership in your club.</p>
                </div>
              </div>

              {pendingMembers.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No pending join requests right now.</p>
              ) : (
                <div className="space-y-3">
                  {pendingMembers.map((m) => (
                    <div
                      key={m.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-bold text-slate-900 text-sm">
                          {m.student?.name || 'Student'}
                          {m.student?.usn ? (
                            <span className="ml-2 font-mono text-xs font-semibold text-sky-700">
                              {m.student.usn}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {m.student_email} &bull; {m.student?.college || ''} (Year {m.student?.year || '-'})
                        </div>
                        {m.note && (
                          <p className="mt-2 text-xs text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-1.5 italic">
                            &ldquo;{m.note}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === m.id}
                          onClick={() => handleReviewMember(m.id, 'approved')}
                          className="px-3.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busyId === m.id}
                          onClick={() => handleReviewMember(m.id, 'rejected')}
                          className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition disabled:opacity-50"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Active Club Members ({approvedMembers.length})
                  </h2>
                  <p className="text-xs text-slate-500">Assign student member roles within the club.</p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search members..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              {filteredApprovedMembers.length === 0 ? (
                <EmptyState
                  icon={<Users className="w-6 h-6 text-sky-700" />}
                  title="No approved student members yet"
                  description="Approved student requests from the Clubs Directory will show up here."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Member</th>
                        <th className="py-3 px-4">Academic Details</th>
                        <th className="py-3 px-4">Joined Date</th>
                        <th className="py-3 px-4 text-right">Club Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredApprovedMembers.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{m.student?.name || 'Member'}</div>
                            <div className="text-xs text-slate-500">{m.student_email}</div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {m.student?.usn ? `${m.student.usn} • ` : ''}
                            {m.student?.branch || m.student?.college || ''}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500">
                            {new Date(m.joined_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <select
                              value={m.role}
                              disabled={busyId === m.id}
                              onChange={(e) =>
                                handleRoleChange(m.id, e.target.value as ClubMembershipRow['role'])
                              }
                              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-sky-600 focus:outline-none"
                            >
                              <option value="member">Member</option>
                              <option value="volunteer">Volunteer</option>
                              <option value="core">Core Team</option>
                              <option value="lead">Team Lead</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ANNOUNCEMENTS TAB */}
        {activeTab === 'announcements' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-fit">
              <h2 className="text-base font-extrabold text-slate-900">Publish Club Announcement</h2>
              <p className="text-xs text-slate-500 mt-1">
                Broadcast updates directly to approved club members&apos; feeds and notifications.
              </p>

              <form onSubmit={handlePostAnnouncement} className="space-y-4 mt-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="e.g. Orientation Session Friday 4 PM"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Priority
                  </label>
                  <select
                    value={annPriority}
                    onChange={(e) =>
                      setAnnPriority(e.target.value as 'normal' | 'important' | 'urgent')
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  >
                    <option value="normal">Normal</option>
                    <option value="important">Important</option>
                    <option value="urgent">Urgent Alert</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={annContent}
                    onChange={(e) => setAnnContent(e.target.value)}
                    placeholder="Share venue instructions, prerequisites, or deadlines..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={annPosting}
                  className="w-full py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-sm font-bold transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {annPosting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />}
                  {annPosting ? 'Publishing...' : 'Post Announcement'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-base font-extrabold text-slate-900">
                Published Announcements ({announcements.length})
              </h2>

              {announcements.length === 0 ? (
                <EmptyState
                  icon={<Megaphone className="w-6 h-6 text-sky-700" />}
                  title="No announcements yet"
                  description="Use the compose form to send updates to all members of your club."
                />
              ) : (
                <div className="space-y-3">
                  {announcements.map((a) => (
                    <div
                      key={a.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                a.priority === 'urgent'
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : a.priority === 'important'
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-sky-50 text-sky-700 border-sky-200'
                              }`}
                            >
                              {a.priority}
                            </span>
                            <span className="text-xs text-slate-400">
                              {new Date(a.created_at).toLocaleString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                          <h3 className="font-bold text-slate-900 text-base">{a.title}</h3>
                        </div>

                        <button
                          type="button"
                          disabled={busyId === a.id}
                          onClick={() => handleDeleteAnnouncement(a.id)}
                          className="p-2 rounded-xl border border-slate-200 hover:border-red-200 hover:bg-red-50 text-slate-500 hover:text-red-700 transition"
                          aria-label="Delete announcement"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{a.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <CoordinatorProfileForm
            initialProfile={{
              name: coordinator.name,
              college: coordinator.college,
              phone: coordinator.phone,
              photo_url: coordinator.photo_url,
              occupation: coordinator.occupation,
            }}
          />
        )}
      </div>

      {/* Create / Edit Event Modal */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden my-8">
            <div className="bg-sky-700 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                {editingEvent ? `Edit Event: ${editingEvent.title}` : 'Publish New Club Event'}
              </h3>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEventSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {eventError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{eventError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Cloud Native Hackathon 2026"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={eventForm.description}
                  onChange={(e) => setEventForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe the event goals, format, and takeaways..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Mode *
                  </label>
                  <select
                    value={eventForm.mode}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, mode: e.target.value as 'online' | 'offline' }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  >
                    <option value="offline">Offline (In-Person)</option>
                    <option value="online">Online (Virtual)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Venue / Meeting Link
                  </label>
                  <input
                    type="text"
                    value={eventForm.venue}
                    onChange={(e) => setEventForm((p) => ({ ...p, venue: e.target.value }))}
                    placeholder="Auditorium A / Meet URL"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                {editingEvent && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Status
                    </label>
                    <select
                      value={eventForm.status}
                      onChange={(e) =>
                        setEventForm((p) => ({
                          ...p,
                          status: e.target.value as 'upcoming' | 'ongoing' | 'past',
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="ongoing">Ongoing / Live</option>
                      <option value="past">Past / Completed</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Capacity
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={eventForm.capacity}
                    onChange={(e) => setEventForm((p) => ({ ...p, capacity: e.target.value }))}
                    placeholder="Unlimited"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Team Size *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={eventForm.teamSize}
                    onChange={(e) => setEventForm((p) => ({ ...p, teamSize: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Fee ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={eventForm.registrationFee}
                    onChange={(e) => setEventForm((p) => ({ ...p, registrationFee: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Prize Pool ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={eventForm.prizePool}
                    onChange={(e) => setEventForm((p) => ({ ...p, prizePool: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Start Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={eventForm.startDate}
                    onChange={(e) => setEventForm((p) => ({ ...p, startDate: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    End Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={eventForm.endDate}
                    onChange={(e) => setEventForm((p) => ({ ...p, endDate: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    RSVP Deadline *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={eventForm.registrationDeadline}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, registrationDeadline: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Event Agenda / Schedule
                </label>
                <textarea
                  rows={3}
                  value={eventForm.agenda}
                  onChange={(e) => setEventForm((p) => ({ ...p, agenda: e.target.value }))}
                  placeholder="10:00 AM Check-in • 10:30 AM Keynote • 02:00 PM Judging..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Cover Banner Upload (optional)
                  </label>
                  <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer text-xs font-semibold text-slate-700 transition">
                    <Upload className="w-4 h-4 text-sky-700" />
                    <span className="truncate">{bannerFile ? bannerFile.name : 'Choose banner image...'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setBannerFile(file);
                        setBannerPreview(URL.createObjectURL(file));
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Or Cover Banner URL
                  </label>
                  <input
                    type="url"
                    value={eventForm.photoUrl}
                    onChange={(e) => {
                      setEventForm((p) => ({ ...p, photoUrl: e.target.value }));
                      if (!bannerFile) setBannerPreview(e.target.value);
                    }}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              {bannerPreview && (
                <img
                  src={bannerPreview}
                  alt="Banner preview"
                  className="h-32 w-full object-cover rounded-xl border border-slate-200"
                />
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={eventSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition flex items-center gap-2 disabled:opacity-60"
                >
                  {eventSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingEvent ? 'Save Event Changes' : 'Publish Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <QrScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />
    </AppShell>
  );
}
