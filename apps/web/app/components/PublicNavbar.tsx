/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { Activity, ArrowRight } from 'lucide-react';
import type { CurrentSessionContext } from '../../lib/queries';

export function PublicNavbar({ session }: { session: CurrentSessionContext | null }) {
  const dashboardHref =
    session?.role === 'coordinator'
      ? '/coordinator'
      : session?.role === 'student'
        ? '/student'
        : '/get-started';

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-sky-700 flex items-center justify-center text-white shadow-sm group-hover:bg-sky-800 transition">
            <Activity className="w-5 h-5 stroke-[2.5]" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            Club<span className="text-sky-700">Pulse</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
          <Link href="/" className="hover:text-sky-700 transition-colors">
            Home
          </Link>
          <Link href="/clubs" className="hover:text-sky-700 transition-colors">
            Clubs Directory
          </Link>
          <Link href="/events" className="hover:text-sky-700 transition-colors">
            Events Hub
          </Link>
          <Link href="/#how-it-works" className="hover:text-sky-700 transition-colors">
            How It Works
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          {session ? (
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold shadow-sm transition"
            >
              {session.avatarUrl && (
                <img
                  src={session.avatarUrl}
                  alt={session.name}
                  className="w-5 h-5 rounded-full object-cover border border-white/40"
                />
              )}
              <span>My Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/get-started"
                className="px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-sky-700 transition"
              >
                Sign In
              </Link>
              <Link
                href="/signup/student"
                className="px-4 py-2 text-sm font-semibold bg-sky-700 hover:bg-sky-800 text-white rounded-xl shadow-sm transition"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
