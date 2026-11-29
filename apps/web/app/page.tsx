/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  MapPin,
  QrCode,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  getCachedClubs,
  getCachedEvents,
  getCurrentSessionContext,
  getEventRegistrationCounts,
  getPlatformOverviewStats,
} from '../lib/queries';
import { EmptyState } from '@repo/ui/empty-state';
import { FaqAccordion } from './components/FaqAccordion';
import { LandingClubsShowcase } from './components/LandingClubsShowcase';
import { PublicNavbar } from './components/PublicNavbar';

export const revalidate = 0;

export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const message = params?.message as string | undefined;

  const [session, stats, clubs, allEvents, regCounts] = await Promise.all([
    getCurrentSessionContext(),
    getPlatformOverviewStats(),
    getCachedClubs(false),
    getCachedEvents(),
    getEventRegistrationCounts(),
  ]);

  const featuredEvents = allEvents
    .filter((e) => e.status === 'upcoming' || e.status === 'ongoing')
    .slice(0, 6);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans antialiased flex flex-col">
      {message && (
        <div className="bg-sky-700 text-white px-6 py-3 text-sm font-medium z-50 relative flex items-center justify-center shadow-sm">
          <span className="flex-1 text-center">{message}</span>
          <Link
            href="/"
            className="absolute right-4 p-1 hover:bg-sky-800 rounded-full transition"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </Link>
        </div>
      )}

      <PublicNavbar session={session} />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-sky-50/70 via-white to-white pt-16 pb-20 md:pt-24 md:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold mb-6">
            <Sparkles className="w-3.5 h-3.5 text-sky-700" />
            <span>Campus Club &amp; Event Operations Platform</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.12] max-w-4xl">
            One Crisp Hub for{' '}
            <span className="text-sky-700">Student Clubs</span>, Events &amp; Check-Ins
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
            Discover campus organizations, RSVP with instant QR digital passes, earn participation
            certificates, and empower coordinators with attendance scanning and budget ledgers.
          </p>

          {/* Role CTAs */}
          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full sm:w-auto">
            <Link
              href="/signup/student"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm sm:text-base font-bold bg-sky-700 hover:bg-sky-800 text-white rounded-xl shadow-md shadow-sky-900/10 transition"
            >
              <span>Join as a Student</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/signup/coordinator"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm sm:text-base font-bold bg-white text-slate-900 border border-slate-300 hover:border-sky-400 hover:text-sky-700 rounded-xl shadow-2xs transition"
            >
              <Building2 className="w-4 h-4 text-sky-700" />
              <span>Register as Coordinator</span>
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-slate-500">
            <Link href="/clubs" className="hover:text-sky-700 transition">
              Browse Clubs Directory →
            </Link>
            <Link href="/events" className="hover:text-sky-700 transition">
              Explore Upcoming Events →
            </Link>
            <Link href="/login" className="hover:text-sky-700 transition">
              Already have an account? Sign In →
            </Link>
          </div>

          {/* Live Platform Stats */}
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-3xl">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs text-left flex items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900">{stats.activeClubs}</p>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active Clubs
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs text-left flex items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900">{stats.upcomingEvents}</p>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Upcoming Events
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs text-left flex items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900">{stats.registeredStudents}</p>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Registered Students
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Upcoming Events */}
      <section className="py-20 bg-slate-50/70 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-sky-700">
                Happening on Campus
              </span>
              <h2 className="mt-1 text-3xl font-extrabold text-slate-900 tracking-tight">
                Featured Upcoming Events
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-700 hover:text-sky-800"
            >
              <span>View All Events</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {featuredEvents.length === 0 ? (
            <EmptyState
              icon={<Calendar className="w-6 h-6" />}
              title="No upcoming events yet"
              description="Once club coordinators publish upcoming workshops, hackathons, or competitions, they will appear right here."
              action={
                <Link
                  href="/events"
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800 transition"
                >
                  Open Events Hub
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredEvents.map((evt) => {
                const count = regCounts[evt.id] || 0;
                const capacity = evt.capacity || 0;
                const pct = capacity > 0 ? Math.min(100, Math.round((count / capacity) * 100)) : 0;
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
                          <Calendar className="w-8 h-8 text-sky-700/60" />
                        </div>
                      )}
                      <div className="p-6">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-bold text-sky-700 truncate">
                            {evt.clubs?.name || 'Campus Club'}
                          </span>
                          <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                            {evt.mode}
                          </span>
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
                        </div>

                        {capacity > 0 && (
                          <div className="mt-4">
                            <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                              <span>Capacity</span>
                              <span>
                                {Math.max(0, capacity - count)} / {capacity} seats left
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full bg-sky-700 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-sky-700">
                      <span>View Event &amp; RSVP</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Club Categories Filter & Showcase */}
      <section className="py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-sky-700">
              Explore Organizations
            </span>
            <h2 className="mt-1 text-3xl font-extrabold text-slate-900 tracking-tight">
              Browse Clubs by Category
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Find communities aligned with your interests and request membership directly.
            </p>
          </div>
          <LandingClubsShowcase clubs={clubs} />
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-slate-50/70 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Built for Students, Coordinators &amp; Campus Admins
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-2xs">
              <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center mb-5">
                <QrCode className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">QR Digital Passes &amp; Certificates</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Every RSVP generates a unique scannable pass for fast venue check-in and unlocks
                downloadable participation certificates.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-2xs">
              <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center mb-5">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Membership &amp; Announcements</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Coordinators approve student join requests, assign committee roles, and broadcast
                club updates with instant notifications.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-2xs">
              <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center mb-5">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Transparent Budgets &amp; Audits</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Treasurers log categorized income and expenses with receipts and CSV exports while
                administrators oversee platform governance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>
          <FaqAccordion />
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-50 py-12 text-slate-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-sky-700 flex items-center justify-center text-white">
              <Activity className="w-4 h-4 stroke-[2.5]" />
            </div>
            <span className="font-bold text-slate-900 text-sm">
              Club<span className="text-sky-700">Pulse</span>
            </span>
          </div>

          <div className="flex items-center gap-6 font-medium">
            <Link href="/clubs" className="hover:text-sky-700 transition">
              Clubs
            </Link>
            <Link href="/events" className="hover:text-sky-700 transition">
              Events
            </Link>
            <Link href="/get-started" className="hover:text-sky-700 transition">
              Sign In
            </Link>
            <a
              href="https://github.com/v-sai-sujith/club-managment"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-sky-700 transition"
            >
              GitHub
            </a>
          </div>

          <p className="text-slate-500">
            &copy; {new Date().getFullYear()} ClubPulse &bull; Built by Sai Sujith Vanaparthi
          </p>
        </div>
      </footer>
    </div>
  );
}
