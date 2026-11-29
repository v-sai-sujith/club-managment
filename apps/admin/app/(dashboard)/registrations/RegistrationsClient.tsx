'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@repo/ui/empty-state';
import { exportToCsv } from '@repo/ui/export-utils';
import { useToast } from '@repo/ui/toast';
import { deleteRegistrationGovAction } from '../../actions/governance';
import { CheckCircle2, ClipboardList, Download, Search, Trash2 } from 'lucide-react';

export interface AdminRegistrationItem {
  id: string;
  ticketCode: string | null;
  attended: boolean;
  registeredAt: string;
  eventTitle: string;
  clubName: string;
  studentName: string;
  studentEmail: string;
  usn: string | null;
}

export function RegistrationsClient({
  registrations,
}: {
  registrations: AdminRegistrationItem[];
}) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registrations.filter((r) => {
      if (!q) return true;
      return `${r.studentName} ${r.studentEmail} ${r.usn || ''} ${r.eventTitle} ${r.clubName} ${r.ticketCode || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [registrations, search]);

  const handleExport = () => {
    const headers = ['Registered At', 'Student Name', 'Email', 'USN', 'Event', 'Club', 'Ticket Code', 'Attended'];
    const rows = filtered.map((r) => [
      r.registeredAt,
      r.studentName,
      r.studentEmail,
      r.usn || '',
      r.eventTitle,
      r.clubName,
      r.ticketCode || '',
      r.attended ? 'Yes' : 'No',
    ]);
    exportToCsv('campus-registrations.csv', headers, rows);
    showSuccess('Registrations exported to CSV.');
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    const res = await deleteRegistrationGovAction(id);
    setBusyId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess('Registration removed.');
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Event Registrations &amp; Check-Ins
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Platform-wide view of student RSVPs, pass codes, and attendance verification status.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition disabled:opacity-50 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          Export CSV ({filtered.length})
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student, USN, event, club, or pass code..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="w-6 h-6 text-sky-700" />}
          title="No matching registrations"
          description="Student event registrations will appear here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-5">Event &amp; Club</th>
                  <th className="py-3.5 px-5">Ticket Code</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{r.studentName}</div>
                      <div className="text-xs text-slate-500">
                        {r.studentEmail}
                        {r.usn ? ` • ${r.usn}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-slate-800 text-xs">{r.eventTitle}</div>
                      <div className="text-xs text-sky-700">{r.clubName}</div>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-slate-700">
                      {r.ticketCode || '—'}
                    </td>
                    <td className="py-3.5 px-5">
                      {r.attended ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          Checked In
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold">
                          Registered
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 transition disabled:opacity-50"
                        aria-label="Delete registration"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
  );
}
