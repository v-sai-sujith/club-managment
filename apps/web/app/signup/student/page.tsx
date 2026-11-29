import Link from 'next/link';
import { studentSignupAction } from '../../actions/auth';
import { isSupabaseConfigured } from '../../../lib/supabase';
import { SubmitButton } from '../../components/SubmitButton';
import { Activity, ShieldCheck, AlertCircle } from 'lucide-react';

export default async function StudentSignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const error = params.error;
  const configured = isSupabaseConfigured();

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
          <Link href="/login?role=student" className="text-xs sm:text-sm font-semibold text-sky-700 hover:underline">
            Already registered? Sign In
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg mx-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-lg shadow-slate-200/50 p-8 sm:p-10 text-left">
            <div className="text-center mb-7">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 bg-sky-50 text-sky-700 border border-sky-200">
                Student Portal
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Create Student Profile
              </h1>
              <p className="text-slate-500 text-sm mt-1.5">
                Get instant access to campus events, QR passes, and club memberships.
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

            <form action={studentSignupAction} className="space-y-4">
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
                    placeholder="Alex Johnson"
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
                  placeholder="student@university.edu"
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    College / Department
                  </label>
                  <input
                    type="text"
                    name="college"
                    required
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition"
                    placeholder="School of Engineering"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Year of Study
                  </label>
                  <select
                    name="year"
                    required
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition"
                  >
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                    <option value="5">5th Year+</option>
                  </select>
                </div>
              </div>

              <SubmitButton
                idleText="Create Student Account"
                pendingText="Creating Account..."
                className="w-full mt-2 py-3 bg-sky-700 hover:bg-sky-800 text-white rounded-xl font-bold text-sm transition shadow-sm"
              />
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs sm:text-sm text-slate-600">
              Already have an account?{' '}
              <Link href="/login?role=student" className="text-sky-700 font-bold hover:underline ml-1">
                Sign In
              </Link>
            </div>
          </div>

          <div className="mt-6 text-center flex items-center justify-center gap-2 text-xs text-slate-500 font-medium">
            <ShieldCheck className="w-4 h-4 text-sky-700" />
            <span>You can add USN, branch, semester, and photo in your profile right after signup.</span>
          </div>
        </div>
      </main>

      <footer className="w-full bg-white border-t border-slate-200 py-4 px-6 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} ClubPulse Campus Platform
      </footer>
    </div>
  );
}
