'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { downloadEventIcs } from '@repo/ui/export-utils';
import { useToast } from '@repo/ui/toast';
import { CalendarPlus, CheckCircle2, Loader2, QrCode, XCircle } from 'lucide-react';
import { cancelRegistrationAction, registerForEventAction } from '../../actions/event';

interface EventDetailActionsProps {
  eventId: string;
  eventTitle: string;
  eventDescription: string;
  startDate: string;
  endDate: string;
  location?: string | null;
  clubName?: string | null;
  isLoggedIn: boolean;
  isStudent: boolean;
  isRegistered: boolean;
  isAttended: boolean;
  ticketCode?: string | null;
  isDeadlinePassed: boolean;
  isFull: boolean;
}

export function EventDetailActions({
  eventId,
  eventTitle,
  eventDescription,
  startDate,
  endDate,
  location,
  clubName,
  isLoggedIn,
  isStudent,
  isRegistered,
  isAttended,
  ticketCode,
  isDeadlinePassed,
  isFull,
}: EventDetailActionsProps) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  const handleRsvp = async () => {
    setLoading(true);
    try {
      const res = await registerForEventAction(eventId);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(res.message || 'Registered successfully!');
        router.refresh();
      }
    } catch {
      toast.error('Failed to complete registration.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Cancel your registration for this event?')) return;
    setLoading(true);
    try {
      const res = await cancelRegistrationAction(eventId);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.info('Registration cancelled.');
        router.refresh();
      }
    } catch {
      toast.error('Failed to cancel registration.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCalendar = () => {
    downloadEventIcs({
      id: eventId,
      title: eventTitle,
      description: eventDescription,
      startDate,
      endDate,
      location,
      clubName,
    });
    toast.success('Calendar file (.ics) downloaded');
  };

  return (
    <div className="space-y-3">
      {!isLoggedIn ? (
        <Link
          href="/login?role=student"
          className="block w-full text-center py-3.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold text-sm shadow-sm transition"
        >
          Sign In to RSVP
        </Link>
      ) : !isStudent ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs font-semibold text-slate-600">
          Log in with a student account to RSVP
        </div>
      ) : isRegistered ? (
        <div className="space-y-2.5">
          <div className="w-full py-3.5 px-4 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl font-bold text-sm flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {isAttended ? 'Checked In & Attended' : 'Registered (RSVP Confirmed)'}
          </div>
          {ticketCode && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-2.5 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-700">Pass ID</p>
              <p className="font-mono text-sm font-extrabold text-slate-900">{ticketCode}</p>
            </div>
          )}
          <Link
            href="/student"
            className="w-full py-2.5 px-4 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <QrCode className="w-4 h-4" />
            Open Digital QR Pass
          </Link>
          {!isAttended && (
            <button
              type="button"
              onClick={handleCancel}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:border-rose-200 hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
              Cancel Registration
            </button>
          )}
        </div>
      ) : isDeadlinePassed ? (
        <div className="w-full text-center py-3.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl font-bold text-sm">
          Registration Closed
        </div>
      ) : isFull ? (
        <div className="w-full text-center py-3.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl font-bold text-sm">
          Event Capacity Full
        </div>
      ) : (
        <button
          type="button"
          onClick={handleRsvp}
          disabled={loading}
          className="w-full py-3.5 bg-sky-700 hover:bg-sky-800 text-white rounded-xl font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? 'Confirming RSVP...' : 'One-Click RSVP'}
        </button>
      )}

      <button
        type="button"
        onClick={handleAddToCalendar}
        className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:border-sky-300 hover:text-sky-700 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition"
      >
        <CalendarPlus className="w-4 h-4 text-sky-700" />
        Add to Calendar (.ics)
      </button>
    </div>
  );
}
