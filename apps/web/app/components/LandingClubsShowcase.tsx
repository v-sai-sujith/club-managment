/* eslint-disable @next/next/no-img-element */
'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ClubRow } from '@repo/supabase';
import { EmptyState } from '@repo/ui/empty-state';
import { ArrowRight, Building2 } from 'lucide-react';

export function LandingClubsShowcase({ clubs }: { clubs: ClubRow[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const club of clubs) {
      if (club.category) set.add(club.category);
    }
    return Array.from(set);
  }, [clubs]);

  const filtered = useMemo(() => {
    const list =
      selectedCategory === 'All'
        ? clubs
        : clubs.filter((c) => (c.category || 'General') === selectedCategory);
    return list.slice(0, 6);
  }, [clubs, selectedCategory]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition border ${
              selectedCategory === cat
                ? 'bg-sky-700 text-white border-sky-700 shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-6 h-6" />}
          title="No clubs published yet"
          description="Clubs created by administrators will appear here automatically for students to discover and join."
          action={
            <Link
              href="/clubs"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800 transition"
            >
              Explore Clubs Directory
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((club) => (
            <Link
              key={club.id}
              href={`/clubs/${club.slug || club.id}`}
              className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-sky-300 hover:shadow-lg hover:shadow-sky-900/5 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3.5 mb-4">
                  <img
                    src={club.logo_url}
                    alt={club.name}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-800">
                      {club.category || 'General'}
                    </span>
                    <h3 className="mt-1 truncate text-base font-bold text-slate-900 group-hover:text-sky-700 transition">
                      {club.name}
                    </h3>
                  </div>
                </div>
                <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">{club.description}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-sky-700">
                <span>View Club &amp; Join</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
