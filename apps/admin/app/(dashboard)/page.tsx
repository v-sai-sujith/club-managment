import Link from 'next/link';
import { createAdminServiceClient } from '../../lib/supabase';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  ClipboardList,
  DollarSign,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';

export const revalidate = 0;

export default async function AdminExecutiveDashboardPage() {
  const serviceClient = createAdminServiceClient();

  const [
    { data: clubs },
    { data: events },
    { data: registrations },
    { data: transactions },
    { data: pendingCoords },
    { count: studentCount },
    { data: auditLogs },
  ] = await Promise.all([
    serviceClient.from('clubs').select('id, name, category, is_archived'),
    serviceClient.from('events').select('id, club_id, status'),
    serviceClient.from('registrations').select('id, event_id, registered_at, attended'),
    serviceClient.from('transactions').select('type, amount'),
    serviceClient
      .from('coordinator_profiles')
      .select('user_id, name, occupation, clubs(name)')
      .eq('status', 'pending')
      .order('name', { ascending: true }),
    serviceClient.from('student_profiles').select('*', { count: 'exact', head: true }),
    serviceClient
      .from('admin_audit_log')
      .select('id, action, target_table, timestamp')
      .order('timestamp', { ascending: false })
      .limit(5),
  ]);

  const activeClubs = (clubs || []).filter((c) => !c.is_archived);
  const archivedClubsCount = (clubs || []).length - activeClubs.length;
  const allEvents = events || [];
  const allRegs = registrations || [];

  let totalIncome = 0;
  let totalExpense = 0;
  for (const tx of transactions || []) {
    if (tx.type === 'income') totalIncome += Number(tx.amount);
    else totalExpense += Number(tx.amount);
  }
  const netBalance = totalIncome - totalExpense;

  // Build 14-day registrations chart series
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dailySeries: Array<{ label: string; dateKey: string; count: number }> = [];
  const countsByDate: Record<string, number> = {};

  for (const r of allRegs) {
    const key = new Date(r.registered_at).toISOString().slice(0, 10);
    countsByDate[key] = (countsByDate[key] || 0) + 1;
  }

  for (let i = 13; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    dailySeries.push({
      dateKey: key,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      count: countsByDate[key] || 0,
    });
  }
  const maxDailyCount = Math.max(1, ...dailySeries.map((d) => d.count));

  // Build Club Activity Rankings
  const eventToClubMap = new Map(allEvents.map((e) => [e.id, e.club_id]));
  const clubStatsMap = new Map<
    string,
    { id: string; name: string; category: string; events: number; registrations: number }
  >();

  for (const c of activeClubs) {
    clubStatsMap.set(c.id, {
      id: c.id,
      name: c.name,
      category: c.category || 'General',
      events: 0,
      registrations: 0,
    });
  }

  for (const e of allEvents) {
    const entry = clubStatsMap.get(e.club_id);
    if (entry) entry.events += 1;
  }

  for (const r of allRegs) {
    const cid = eventToClubMap.get(r.event_id);
    if (cid) {
      const entry = clubStatsMap.get(cid);
      if (entry) entry.registrations += 1;
    }
  }

  const clubRankings = Array.from(clubStatsMap.values())
    .sort((a, b) => b.registrations * 3 + b.events * 5 - (a.registrations * 3 + a.events * 5))
    .slice(0, 6);
  const maxRankScore = Math.max(
    1,
    ...clubRankings.map((c) => c.registrations + c.events)
  );

  const pendingList = pendingCoords || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Executive Analytics Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Platform-wide campus activity, registrations telemetry, club rankings, and governance alerts.
          </p>
        </div>

        <Link
          href="/coordinators"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition shadow-sm self-start sm:self-auto"
        >
          <UserCheck className="w-4 h-4" />
          Review Approvals ({pendingList.length})
        </Link>
      </div>

      {/* Pending Approvals Alert Banner */}
      {pendingList.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-amber-900">
                {pendingList.length} Coordinator Application{pendingList.length > 1 ? 's' : ''} Awaiting Review
              </h2>
              <p className="text-xs text-amber-800 mt-0.5">
                Verify identity proof documents before granting club management access.
              </p>
            </div>
          </div>
          <Link
            href="/coordinators"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shrink-0"
          >
            Inspect Queue
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Platform KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Link href="/clubs" className="bg-white border border-slate-200 hover:border-sky-300 rounded-2xl p-5 shadow-sm transition">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Active Clubs</span>
            <Building2 className="w-4 h-4 text-sky-700" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{activeClubs.length}</div>
          <div className="text-xs text-slate-500 mt-1">{archivedClubsCount} archived</div>
        </Link>

        <Link href="/users/all" className="bg-white border border-slate-200 hover:border-sky-300 rounded-2xl p-5 shadow-sm transition">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Registered Students</span>
            <Users className="w-4 h-4 text-sky-700" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{studentCount || 0}</div>
          <div className="text-xs text-slate-500 mt-1">Verified campus accounts</div>
        </Link>

        <Link href="/events" className="bg-white border border-slate-200 hover:border-sky-300 rounded-2xl p-5 shadow-sm transition">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Campus Events</span>
            <Calendar className="w-4 h-4 text-sky-700" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{allEvents.length}</div>
          <div className="text-xs text-slate-500 mt-1">
            {allEvents.filter((e) => e.status !== 'past').length} upcoming or live
          </div>
        </Link>

        <Link href="/registrations" className="bg-white border border-slate-200 hover:border-sky-300 rounded-2xl p-5 shadow-sm transition">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Event RSVPs</span>
            <ClipboardList className="w-4 h-4 text-sky-700" />
          </div>
          <div className="text-2xl font-extrabold text-sky-700 mt-2">{allRegs.length}</div>
          <div className="text-xs text-slate-500 mt-1">
            {allRegs.filter((r) => r.attended).length} checked in
          </div>
        </Link>

        <Link href="/transactions" className="bg-white border border-slate-200 hover:border-sky-300 rounded-2xl p-5 shadow-sm transition">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Net Treasury</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div
            className={`text-2xl font-extrabold mt-2 ${
              netBalance >= 0 ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            ${netBalance.toFixed(0)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Cross-club balance</div>
        </Link>
      </div>

      {/* Charts & Rankings Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Registrations Over Time Chart */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-sky-700" />
                Event Registrations (Last 14 Days)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Daily student RSVP volume across all campus clubs</p>
            </div>
            <span className="text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-full">
              {dailySeries.reduce((s, d) => s + d.count, 0)} RSVPs in 14d
            </span>
          </div>

          <div className="pt-2">
            <svg viewBox="0 0 700 180" className="w-full h-48 overflow-visible" role="img" aria-label="Registrations over last 14 days">
              {[0.25, 0.5, 0.75, 1].map((line) => (
                <line
                  key={line}
                  x1="0"
                  x2="700"
                  y1={140 - line * 120}
                  y2={140 - line * 120}
                  stroke="#e2e8f0"
                  strokeDasharray="4 4"
                />
              ))}
              {dailySeries.map((day, idx) => {
                const barH = Math.max(4, Math.round((day.count / maxDailyCount) * 120));
                const x = idx * 50 + 10;
                const y = 140 - barH;
                return (
                  <g key={day.dateKey}>
                    <rect
                      x={x}
                      y={y}
                      width="30"
                      height={barH}
                      rx="6"
                      fill={day.count > 0 ? '#0369a1' : '#e2e8f0'}
                    />
                    <text
                      x={x + 15}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#0f172a"
                    >
                      {day.count > 0 ? day.count : ''}
                    </text>
                    {idx % 2 === 0 && (
                      <text
                        x={x + 15}
                        y="162"
                        textAnchor="middle"
                        fontSize="10"
                        fill="#64748b"
                      >
                        {day.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Club Activity Rankings */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-700" />
                Club Activity Rankings
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Ranked by hosted events &amp; attendance</p>
            </div>
            <Link href="/clubs" className="text-xs font-semibold text-sky-700 hover:underline">
              All
            </Link>
          </div>

          {clubRankings.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No active clubs yet.</p>
          ) : (
            <div className="space-y-3.5">
              {clubRankings.map((club, index) => {
                const score = club.registrations + club.events;
                const pct = Math.max(8, Math.round((score / maxRankScore) * 100));
                return (
                  <div key={club.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 truncate">
                        #{index + 1} {club.name}
                      </span>
                      <span className="text-slate-500 shrink-0 ml-2">
                        {club.events} ev &bull; {club.registrations} reg
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-sky-700 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Governance Row: Pending Queue + Recent Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">Pending Coordinator Requests</h2>
            <Link href="/coordinators" className="text-xs font-semibold text-sky-700 hover:underline">
              Open Review Queue &rarr;
            </Link>
          </div>

          {pendingList.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No pending coordinator applications.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingList.slice(0, 5).map((c) => (
                <div key={c.user_id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm text-slate-900">{c.name}</div>
                    <div className="text-xs text-slate-500 capitalize">
                      {c.occupation.replace(/_/g, ' ')} &bull;{' '}
                      {(c.clubs as unknown as { name: string } | null)?.name || 'Club'}
                    </div>
                  </div>
                  <Link
                    href="/coordinators"
                    className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 hover:bg-sky-100 text-xs font-bold transition"
                  >
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-700" />
              Recent Audit Log
            </h2>
            <Link href="/audit-logs" className="text-xs font-semibold text-sky-700 hover:underline">
              Full Log &rarr;
            </Link>
          </div>

          {!auditLogs || auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No administrative actions recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 font-bold shrink-0">
                      {log.action}
                    </span>
                    <span className="text-slate-600 truncate">{log.target_table}</span>
                  </div>
                  <span className="text-slate-400 shrink-0">
                    {new Date(log.timestamp).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
