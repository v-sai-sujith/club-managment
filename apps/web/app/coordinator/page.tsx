import Link from 'next/link';
import { redirect } from 'next/navigation';
import type {
  ClubAnnouncementRow,
  ClubMembershipRow,
  ClubRow,
  CoordinatorProfileRow,
  EventRow,
  StudentProfileRow,
  TransactionRow,
} from '@repo/supabase';
import { createServerSideClient, createServiceClient } from '../../lib/supabase';
import { getUserNotifications } from '../../lib/queries';
import { logoutAction } from '../actions/auth';
import { CoordinatorDashboardClient } from './CoordinatorDashboardClient';
import { Activity, AlertCircle, Clock } from 'lucide-react';

export const revalidate = 0;

export interface CoordinatorRegistrationItem {
  id: string;
  event_id: string;
  student_user_id: string;
  registered_at: string;
  ticket_code: string | null;
  attended: boolean;
  checked_in_at: string | null;
  student: Pick<StudentProfileRow, 'name' | 'college' | 'year' | 'phone' | 'usn' | 'branch'> | null;
  student_email: string;
  event_title: string;
}

export interface CoordinatorMembershipItem extends ClubMembershipRow {
  student: Pick<StudentProfileRow, 'name' | 'college' | 'year' | 'phone' | 'usn' | 'branch' | 'avatar_url'> | null;
  student_email: string;
}

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function CoordinatorDashboardPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const activeTab = typeof params.tab === 'string' ? params.tab : 'overview';

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const serviceClient = createServiceClient();
  const { data: coord } = await serviceClient
    .from('coordinator_profiles')
    .select('*, clubs(*)')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!coord) {
    const { data: student } = await serviceClient
      .from('student_profiles')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (student) redirect('/student');
    redirect('/get-started');
  }

  const coordinator = coord as CoordinatorProfileRow & { clubs: ClubRow | null };

  // Handle Pending / Rejected Approval View
  if (coordinator.status !== 'approved') {
    const isRejected = coordinator.status === 'rejected';
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
        <header className="w-full border-b border-slate-200 bg-white px-6 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-sky-700 text-white flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <span className="text-lg font-extrabold text-slate-900">
                Club<span className="text-sky-700">Pulse</span>
              </span>
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition"
              >
                Sign Out
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-lg shadow-slate-200/50 space-y-4">
            <div
              className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center border ${
                isRejected
                  ? 'bg-red-50 border-red-200 text-red-600'
                  : 'bg-amber-50 border-amber-200 text-amber-600'
              }`}
            >
              {isRejected ? <AlertCircle className="w-8 h-8" /> : <Clock className="w-8 h-8" />}
            </div>

            <span
              className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                isRejected
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              Status: {coordinator.status}
            </span>

            <h1 className="text-2xl font-extrabold text-slate-900">
              {isRejected ? 'Application Not Approved' : 'Pending Administrator Approval'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {isRejected
                ? 'Your coordinator application was declined by the campus administrator.'
                : `Your application for ${coordinator.clubs?.name || 'your club'} (${coordinator.occupation.replace(/_/g, ' ')}) is under review.`}
            </p>

            {coordinator.review_notes && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-left text-xs text-slate-700">
                <div className="font-bold text-slate-500 uppercase tracking-wider mb-1">Admin Notes</div>
                <p>{coordinator.review_notes}</p>
              </div>
            )}

            <Link
              href="/"
              className="inline-block w-full py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold transition"
            >
              Back to Campus Home
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Parallel fetches for club dashboard
  const [
    { data: eventsData },
    { data: txData },
    notifications,
    { data: memData, error: memError },
    { data: annData, error: annError },
  ] = await Promise.all([
    serviceClient
      .from('events')
      .select('*')
      .eq('club_id', coordinator.club_id)
      .order('start_date', { ascending: true }),
    serviceClient
      .from('transactions')
      .select('*')
      .eq('club_id', coordinator.club_id)
      .order('date', { ascending: false }),
    getUserNotifications(user.id),
    serviceClient
      .from('club_memberships')
      .select('*, student_profiles(name, college, year, phone, usn, branch, avatar_url, profiles(email))')
      .eq('club_id', coordinator.club_id)
      .order('joined_at', { ascending: false }),
    serviceClient
      .from('club_announcements')
      .select('*')
      .eq('club_id', coordinator.club_id)
      .order('created_at', { ascending: false }),
  ]);

  const events: EventRow[] = eventsData || [];
  const transactions: TransactionRow[] = txData || [];
  const eventIds = events.map((e) => e.id);
  const eventTitleMap = new Map(events.map((e) => [e.id, e.title]));

  let registrations: CoordinatorRegistrationItem[] = [];
  if (eventIds.length > 0) {
    const { data: regsData } = await serviceClient
      .from('registrations')
      .select(
        'id, event_id, student_user_id, registered_at, ticket_code, attended, checked_in_at, student_profiles(name, college, year, phone, usn, branch, profiles(email))'
      )
      .in('event_id', eventIds)
      .order('registered_at', { ascending: false });

    registrations = (regsData || []).map((r) => {
      const sp = r.student_profiles as unknown as
        | (Pick<StudentProfileRow, 'name' | 'college' | 'year' | 'phone' | 'usn' | 'branch'> & {
            profiles: { email: string } | null;
          })
        | null;
      return {
        id: r.id,
        event_id: r.event_id,
        student_user_id: r.student_user_id,
        registered_at: r.registered_at,
        ticket_code: r.ticket_code,
        attended: Boolean(r.attended),
        checked_in_at: r.checked_in_at,
        student: sp
          ? {
              name: sp.name,
              college: sp.college,
              year: sp.year,
              phone: sp.phone,
              usn: sp.usn,
              branch: sp.branch,
            }
          : null,
        student_email: sp?.profiles?.email || '',
        event_title: eventTitleMap.get(r.event_id) || 'Club Event',
      };
    });
  }

  const memberships: CoordinatorMembershipItem[] =
    !memError && memData
      ? memData.map((m) => {
          const sp = m.student_profiles as unknown as
            | (Pick<StudentProfileRow, 'name' | 'college' | 'year' | 'phone' | 'usn' | 'branch' | 'avatar_url'> & {
                profiles: { email: string } | null;
              })
            | null;
          return {
            ...m,
            student: sp
              ? {
                  name: sp.name,
                  college: sp.college,
                  year: sp.year,
                  phone: sp.phone,
                  usn: sp.usn,
                  branch: sp.branch,
                  avatar_url: sp.avatar_url,
                }
              : null,
            student_email: sp?.profiles?.email || '',
          };
        })
      : [];

  const announcements: ClubAnnouncementRow[] = !annError && annData ? annData : [];

  return (
    <CoordinatorDashboardClient
      activeTab={activeTab}
      coordinator={coordinator}
      userEmail={user.email || ''}
      club={coordinator.clubs}
      events={events}
      registrations={registrations}
      memberships={memberships}
      announcements={announcements}
      transactions={transactions}
      notifications={notifications}
    />
  );
}
