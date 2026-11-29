/* eslint-disable @next/next/no-img-element */
'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ClubRow } from '@repo/supabase';
import { EmptyState } from '@repo/ui/empty-state';
import { ArrowRight, Building2, Calendar, Search, Users } from 'lucide-react';

export type ClubDirectoryItem = ClubRow & {
  memberCount: number;
  coordinatorCount: number;
  upcomingEventsCount: number;
  myStatus?: 'pending' | 'approved' | 'rejected' | null;
};

export function ClubsDirectoryClient({ clubs }: { clubs: ClubDirectoryItem[] }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const c of clubs) {
      if (c.category) set.add(c.category);
    }
    return Array.from(set);
  }, [clubs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clubs.filter((club) => {
      const matchesCat = category === 'All' || (club.category || 'General') === category;
      const matchesQuery =
        !q ||
        club.name.toLowerCase().includes(q) ||
        club.description.toLowerCase().includes(q) ||
        (club.category || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [clubs, search, category]);

  return (
    <div className="space-y-6">
      {/* Search and Category Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clubs by name, category, or focus..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/15 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                category === cat
                  ? 'bg-sky-700 text-white border-sky-700 shadow-2xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Directory Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-6 h-6" />}
          title="No clubs match your filter"
          description="Try clearing your search query or selecting a different club category."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
              }}
              className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800 transition"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((club) => (
            <Link
              key={club.id}
              href={`/clubs/${club.slug || club.id}`}
              className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-sky-300 hover:shadow-lg hover:shadow-sky-900/5 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={club.logo_url}
                      alt={club.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-800">
                        {club.category || 'General'}
                      </span>
                      <h3 className="mt-1 text-base font-bold text-slate-900 truncate group-hover:text-sky-700 transition">
                        {club.name}
                      </h3>
                    </div>
                  </div>

                  {club.myStatus && (
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase border ${
                        club.myStatus === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : club.myStatus === 'pending'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {club.myStatus}
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">{club.description}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-sky-700" />
                    {club.memberCount} Members &bull; {club.coordinatorCount} Leads
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-sky-700" />
                    {club.upcomingEventsCount} Events
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-sky-700">
                  <span>View Details &amp; Join</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
