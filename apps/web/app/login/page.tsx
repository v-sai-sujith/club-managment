import Link from 'next/link';
import { Activity } from 'lucide-react';
import { LoginForm } from '../components/LoginForm';
import { isSupabaseConfigured } from '../../lib/supabase';

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function LoginPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const message = params.message as string | undefined;
  const error = params.error as string | undefined;

  let feedbackMessage = '';
  let feedbackType = 'info';

  if (message === 'pending_approval') {
    feedbackMessage = 'Your coordinator application is pending approval by the administrator. Please check back later.';
    feedbackType = 'warning';
  } else if (message) {
    feedbackMessage = message;
    feedbackType = 'info';
  } else if (error) {
    feedbackMessage = error;
    feedbackType = 'error';
  } else if (!isSupabaseConfigured()) {
    feedbackMessage =
      'Backend not connected: add your Supabase credentials to .env in the project root and restart the server to sign in.';
    feedbackType = 'warning';
  }

  const roleParam = params.role as string | undefined;
  const defaultRole = roleParam === 'coordinator' ? 'coordinator' : 'student';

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

          <div className="flex items-center gap-4 text-xs sm:text-sm font-semibold text-slate-600">
            <Link href="/clubs" className="hover:text-sky-700 transition">
              Clubs
            </Link>
            <Link href="/events" className="hover:text-sky-700 transition">
              Events
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <LoginForm feedbackMessage={feedbackMessage} feedbackType={feedbackType} defaultRole={defaultRole} />
      </main>

      <footer className="w-full bg-white border-t border-slate-200 py-4 px-6 md:px-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
          <span>&copy; {new Date().getFullYear()} ClubPulse Campus Platform.</span>
          <div className="flex items-center gap-5 font-medium">
            <Link href="/clubs" className="hover:text-sky-700 transition">
              Clubs Directory
            </Link>
            <Link href="/events" className="hover:text-sky-700 transition">
              Events Hub
            </Link>
            <Link href="/get-started" className="hover:text-sky-700 transition">
              Portals
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
