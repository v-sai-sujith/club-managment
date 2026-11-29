import Link from 'next/link';
import { User, Building2, Activity, ArrowRight, ShieldCheck } from 'lucide-react';

export default function GetStartedPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased flex flex-col justify-between">
      {/* Top Header */}
      <header className="w-full bg-white border-b border-slate-200 py-4 px-6 md:px-12 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-sky-700 flex items-center justify-center text-white font-bold shadow-sm group-hover:bg-sky-800 transition">
              <Activity className="w-5 h-5 stroke-[2.5]" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Club<span className="text-sky-700">Pulse</span>
            </span>
          </Link>

          <div className="flex items-center gap-4 text-xs sm:text-sm font-semibold">
            <Link href="/clubs" className="text-slate-600 hover:text-sky-700 transition">
              Clubs
            </Link>
            <Link href="/events" className="text-slate-600 hover:text-sky-700 transition">
              Events
            </Link>
            <Link href="/" className="text-slate-500 hover:text-sky-700 transition">
              &larr; Home
            </Link>
          </div>
        </div>
      </header>

      {/* Main Role Selection Area */}
      <main className="flex-1 flex items-center justify-center px-6 py-14">
        <div className="max-w-4xl w-full text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-bold uppercase tracking-wider mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            Campus Portal Access
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight">
            Choose Your Portal
          </h1>
          <p className="mt-3 text-slate-600 text-base sm:text-lg max-w-xl mx-auto">
            Sign in or register as a Student or Club Coordinator to manage campus events, memberships, and passes.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7 mt-10 max-w-3xl mx-auto items-stretch">
            {/* Student Card */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-lg hover:border-sky-300 p-8 flex flex-col justify-between text-center transition-all">
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center mb-5">
                  <User className="w-8 h-8 stroke-[2]" />
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900">Student Portal</h2>
                <p className="mt-2.5 text-slate-500 text-sm leading-relaxed">
                  RSVP to events, download digital QR entry passes, join campus clubs, and claim participation certificates.
                </p>
              </div>
              <div className="mt-7 space-y-2.5">
                <Link
                  href="/login?role=student"
                  className="w-full py-3 px-6 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold text-sm transition flex items-center justify-center gap-2 shadow-sm"
                >
                  Sign In as Student
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/signup/student"
                  className="w-full py-2.5 px-6 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-sm transition block"
                >
                  Create Student Account
                </Link>
              </div>
            </div>

            {/* Coordinator Card */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-lg hover:border-sky-300 p-8 flex flex-col justify-between text-center transition-all">
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center mb-5">
                  <Building2 className="w-8 h-8 stroke-[2]" />
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900">Coordinator Portal</h2>
                <p className="mt-2.5 text-slate-500 text-sm leading-relaxed">
                  Host events, scan QR tickets at check-in, approve club members, publish announcements, and manage budgets.
                </p>
              </div>
              <div className="mt-7 space-y-2.5">
                <Link
                  href="/login?role=coordinator"
                  className="w-full py-3 px-6 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold text-sm transition flex items-center justify-center gap-2 shadow-sm"
                >
                  Sign In as Coordinator
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/signup/coordinator"
                  className="w-full py-2.5 px-6 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-sm transition block"
                >
                  Apply as Club Coordinator
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full bg-white border-t border-slate-200 py-4 px-6 md:px-12 text-xs text-slate-500 text-center">
        &copy; {new Date().getFullYear()} ClubPulse &bull; Campus Club Management Platform
      </footer>
    </div>
  );
}
