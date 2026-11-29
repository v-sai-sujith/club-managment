/* eslint-disable @next/next/no-img-element */
'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ClubRow } from '@repo/supabase';
import { EmptyState } from '@repo/ui/empty-state';
import { ArrowRight, Calendar, CheckCircle2, MapPin, Search, Users } from 'lucide-react';
import type { EventWithClub } from '../../lib/queries';

interface EventsHubClientProps {
  events: EventWithClub[];
  clubs: ClubRow[];
  regCounts: Record<string, number>;
  registeredEventIds: string[];
}

export function EventsHubClient({
  events,
  clubs,
  regCounts,
  registeredEventIds,
}: EventsHubClientProps) {
  const [search, setSearch] = useState('');
  const [clubId, setClubId] = useState('all');
  const [mode, setMode] = useState<'all' | 'online' | 'offline'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'upcoming' | 'past'>('all');
  const [seatsOnly, setSeatsOnly] = useState(false);

  const registeredSet = useMemo(() => new Set(registeredEventIds), [registeredEventIds]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);
    const endOfWeek = new Date(startOfToday.getTime() + 7 * 24 * 60 * 60 * 1000);

    return events.filter((evt) => {
      if (clubId !== 'all' && evt.club_id !== clubId) return false;
      if (mode !== 'all' && evt.mode !== mode) return false;

      if (q) {
        const hay = `${evt.title} ${evt.description} ${evt.venue || ''} ${evt.clubs?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      const start = new Date(evt.start_date);
      if (dateFilter === 'today' && !(start >= startOfToday && start < endOfToday)) return false;
      if (dateFilter === 'week' && !(start >= startOfToday && start <= endOfWeek)) return false;
      if (dateFilter === 'upcoming' && evt.status === 'past') return false;
      if (dateFilter === 'past' && evt.status !== 'past') return false;

      if (seatsOnly) {
        const cap = evt.capacity || 0;
        const count = regCounts[evt.id] || 0;
        if (cap > 0 && count >= cap) return false;
        if (new Date() > new Date(evt.registration_deadline)) return false;
      }

      return true;
    });
  }, [events, search, clubId, mode, dateFilter, seatsOnly, regCounts]);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events by title, club, or venue..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/15"
            />
          </div>

          <select
            value={clubId}
            onChange={(e) => setClubId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Clubs</option>
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="upcoming">Upcoming &amp; Live</option>
            <option value="past">Past Events</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'online', 'offline'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize border transition ${
                  mode === m
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-700'
                }`}
              >
                {m === 'all' ? 'All Modes' : m}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={seatsOnly}
              onChange={(e) => setSeatsOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
            />
            Seats Available &amp; Open Only
          </label>
        </div>
      </div>

      {/* Events Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-6 h-6" />}
          title="No events match your criteria"
          description="Try broadening your date, club, mode, or seat availability filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setClubId('all');
                setMode('all');
                setDateFilter('all');
                setSeatsOnly(false);
              }}
              className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800 transition"
            >
              Reset All Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((evt) => {
            const count = regCounts[evt.id] || 0;
            const cap = evt.capacity || 0;
            const remaining = cap > 0 ? Math.max(0, cap - count) : null;
            const pct = cap > 0 ? Math.min(100, Math.round((count / cap) * 100)) : 0;
            const isRegistered = registeredSet.has(evt.id);

            return (
              <Link
                key={evt.id}
                href={`/events/${evt.id}`}
                className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-sky-300 hover:shadow-lg hover:shadow-sky-900/5 transition-all flex flex-col justify-between"
              >
                <div>
                  {evt.photo_urls?.[0] ? (
                    <img
                      src={evt.photo_urls[0]}
                      alt={evt.title}
                      className="h-44 w-full object-cover border-b border-slate-100"
                    />
                  ) : (
                    <div className="h-36 w-full bg-gradient-to-br from-sky-50 to-slate-100 border-b border-slate-100 flex items-center justify-center">
                      <Calendar className="w-8 h-8 text-sky-700/50" />
                    </div>
                  )}

                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold text-sky-700 truncate">
                        {evt.clubs?.name || 'Campus Club'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isRegistered && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" />
                            RSVP&apos;d
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                          {evt.mode}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-sky-700 transition line-clamp-1">
                      {evt.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {evt.description}
                    </p>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-sky-700" />
                        <span>
                          {new Date(evt.start_date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      {evt.venue && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-sky-700" />
                          <span className="truncate">{evt.venue}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-sky-700" />
                        <span>
                          Team Size: {evt.team_size} &bull; Registered: {count}
                        </span>
                      </div>
                    </div>

                    {cap > 0 && remaining !== null && (
                      <div className="mt-4">
                        <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                          <span>Seat Availability</span>
                          <span className={remaining === 0 ? 'text-rose-600 font-bold' : 'text-sky-700 font-bold'}>
                            {remaining === 0 ? 'Full' : `${remaining} / ${cap} left`}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${remaining === 0 ? 'bg-rose-500' : 'bg-sky-700'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-sky-700">
                  <span>{isRegistered ? 'View Pass & Details' : 'View Details & RSVP'}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
