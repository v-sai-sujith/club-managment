'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@repo/ui/empty-state';
import { useToast } from '@repo/ui/toast';
import { deleteEventGovAction, moderateEventGovAction } from '../../actions/governance';
import { Calendar, Search, Trash2 } from 'lucide-react';

export interface AdminEventItem {
  id: string;
  title: string;
  club_name: string;
  mode: 'online' | 'offline';
  status: 'upcoming' | 'ongoing' | 'past';
  venue: string | null;
  capacity: number | null;
  registrations_count: number;
  start_date: string;
  end_date: string;
}

export function EventsClient({ initialEvents }: { initialEvents: AdminEventItem[] }) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'ongoing' | 'past'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialEvents.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (!q) return true;
      return `${e.title} ${e.club_name} ${e.venue || ''}`.toLowerCase().includes(q);
    });
  }, [initialEvents, search, statusFilter]);

  const handleStatusChange = async (id: string, status: 'upcoming' | 'ongoing' | 'past') => {
    setBusyId(id);
    const res = await moderateEventGovAction(id, status);
    setBusyId(null);
    if (res?.error) showError(res.error);
    else {
      showSuccess(`Event status changed to ${status}.`);
      router.refresh();
    }
  };

  const handleDelete = async (id: string, title: string) => {
    setBusyId(id);
    const res = await deleteEventGovAction(id);
    setBusyId(null);
    if (res?.error) showError(res.error);
    else {
      showSuccess(`Deleted event "${title}".`);
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Campus Events Moderation</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Monitor club events, override statuses, and inspect seat fill rates platform-wide.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search event title, club, or venue..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          {(['all', 'upcoming', 'ongoing', 'past'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                statusFilter === st
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-6 h-6 text-sky-700" />}
          title="No matching campus events"
          description="Published events across student clubs appear here for moderation."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Event &amp; Club</th>
                  <th className="py-3.5 px-5">Schedule</th>
                  <th className="py-3.5 px-5">Mode / Venue</th>
                  <th className="py-3.5 px-5">RSVPs</th>
                  <th className="py-3.5 px-5">Moderate Status</th>
                  <th className="py-3.5 px-5 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((evt) => (
                  <tr key={evt.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{evt.title}</div>
                      <div className="text-xs text-sky-700 font-semibold">{evt.club_name}</div>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600 whitespace-nowrap">
                      {new Date(evt.start_date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600 capitalize">
                      {evt.mode}
                      {evt.venue ? ` • ${evt.venue}` : ''}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-bold text-slate-800">
                      {evt.registrations_count}
                      {evt.capacity ? ` / ${evt.capacity}` : ''}
                    </td>
                    <td className="py-3.5 px-5">
                      <select
                        value={evt.status}
                        disabled={busyId === evt.id}
                        onChange={(e) =>
                          handleStatusChange(evt.id, e.target.value as 'upcoming' | 'ongoing' | 'past')
                        }
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        <option value="upcoming">Upcoming</option>
                        <option value="ongoing">Ongoing</option>
                        <option value="past">Past</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        disabled={busyId === evt.id}
                        onClick={() => handleDelete(evt.id, evt.title)}
                        className="p-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 transition disabled:opacity-50"
                        aria-label={`Delete ${evt.title}`}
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
