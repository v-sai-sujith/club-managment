import Link from 'next/link';
import { getCachedClubs } from '../../../lib/queries';
import { isSupabaseConfigured } from '../../../lib/supabase';
import { coordinatorSignupAction } from '../../actions/auth';
import { SubmitButton } from '../../components/SubmitButton';
import { Activity, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';

export const revalidate = 0;

export default async function CoordinatorSignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const configured = isSupabaseConfigured();
  const clubs = await getCachedClubs();
  const params = await searchParams;
  const error = params.error;
  const message = params.message;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased flex flex-col justify-between">
      <header className="w-full border-b border-slate-200 bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-sky-700 flex items-center justify-center text-white shadow-sm group-hover:bg-sky-800 transition">
              <Activity className="w-4 h-4 stroke-[2.5]" />
            </div>
            <span className="text-lg font-extrabold text-slate-900 tracking-tight">
              Club<span className="text-sky-700">Pulse</span>
            </span>
          </Link>
          <Link href="/login?role=coordinator" className="text-xs sm:text-sm font-semibold text-sky-700 hover:underline">
            Coordinator Sign In
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg mx-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-lg shadow-slate-200/50 p-8 sm:p-10 text-left">
            <div className="text-center mb-7">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 bg-sky-50 text-sky-700 border border-sky-200">
                Coordinator Portal
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Coordinator Application
              </h1>
              <p className="text-slate-500 text-sm mt-1.5">
                Apply to manage a student club, publish events, and oversee budgets.
              </p>
            </div>

            {!configured && !error && (
              <div className="mb-5 p-3.5 rounded-xl text-xs sm:text-sm bg-amber-50 text-amber-800 border border-amber-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Backend not connected: add your Supabase credentials to <code>.env</code> and restart the server.
                </span>
              </div>
            )}

            {error && (
              <div className="mb-5 p-3.5 rounded-xl text-xs sm:text-sm bg-red-50 text-red-700 border border-red-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="mb-5 p-3.5 rounded-xl text-xs sm:text-sm bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{message}</span>
              </div>
            )}

            <form action={coordinatorSignupAction} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition"
                    placeholder="Jane Smith"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  University Email
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition"
                  placeholder="coordinator@university.edu"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  name="password"
                  required
                  minLength={6}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition"
                  placeholder="Minimum 6 characters"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  College Name
                </label>
                <input
                  type="text"
                  name="college"
                  required
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition"
                  placeholder="School of Engineering"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Select Club
                  </label>
                  <select
                    name="clubId"
                    required
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition"
                  >
                    <option value="">Choose a club</option>
                    {clubs.map((club) => (
                      <option key={club.id} value={club.id}>
                        {club.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Occupation / Role
                  </label>
                  <select
                    name="occupation"
                    required
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition"
                  >
                    <option value="member">Member</option>
                    <option value="president">President</option>
                    <option value="vice_president">Vice President</option>
                    <option value="treasurer">Treasurer</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Profile Photo (Image)
                  </label>
                  <input
                    type="file"
                    name="photo"
                    accept="image/jpeg,image/png,image/webp"
                    required
                    className="w-full text-xs text-slate-500 file:mr-2.5 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Proof Document (Image/PDF)
                  </label>
                  <input
                    type="file"
                    name="proof"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    required
                    className="w-full text-xs text-slate-500 file:mr-2.5 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 transition"
                  />
                </div>
              </div>

              <SubmitButton
                idleText="Submit Coordinator Application"
                pendingText="Submitting Application..."
                className="w-full mt-2 py-3 bg-sky-700 hover:bg-sky-800 text-white rounded-xl font-bold text-sm transition shadow-sm"
              />
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs sm:text-sm text-slate-600">
              Already approved?{' '}
              <Link href="/login?role=coordinator" className="text-sky-700 font-bold hover:underline ml-1">
                Sign In
              </Link>
            </div>
          </div>

          <div className="mt-6 text-center flex items-center justify-center gap-2 text-xs text-slate-500 font-medium">
            <ShieldCheck className="w-4 h-4 text-sky-700" />
            <span>Applications are reviewed by the campus administrator before portal activation.</span>
          </div>
        </div>
      </main>

      <footer className="w-full bg-white border-t border-slate-200 py-4 px-6 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} ClubPulse Campus Platform
      </footer>
    </div>
  );
}
