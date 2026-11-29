'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@repo/ui/toast';
import { Loader2, UserPlus, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { requestClubMembershipAction, withdrawClubMembershipAction } from '../../actions/club';

interface JoinClubButtonProps {
  clubId: string;
  clubName: string;
  isStudent: boolean;
  isLoggedIn: boolean;
  membershipStatus: 'pending' | 'approved' | 'rejected' | null;
  membershipRole?: string | null;
}

export function JoinClubButton({
  clubId,
  clubName,
  isStudent,
  isLoggedIn,
  membershipStatus,
  membershipRole,
}: JoinClubButtonProps) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState('');
  const [showNoteForm, setShowNoteForm] = useState(false);

  if (!isLoggedIn) {
    return (
      <Link
        href="/login?role=student"
        className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-800 shadow-sm transition"
      >
        <UserPlus className="w-4 h-4" />
        Sign In to Join Club
      </Link>
    );
  }

  if (!isStudent) {
    return (
      <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600">
        Student account required to join
      </span>
    );
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await requestClubMembershipAction(clubId, note);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(res.message || `Request sent to ${clubName}`);
        setShowNoteForm(false);
        setNote('');
        router.refresh();
      }
    } catch {
      toast.error('Failed to submit membership request.');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    setLoading(true);
    try {
      const res = await withdrawClubMembershipAction(clubId);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.info('Membership request withdrawn');
        router.refresh();
      }
    } catch {
      toast.error('Failed to withdraw request.');
    } finally {
      setLoading(false);
    }
  };

  if (membershipStatus === 'approved') {
    return (
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="w-4 h-4" />
          Member ({membershipRole || 'member'})
        </span>
        <button
          type="button"
          onClick={handleWithdraw}
          disabled={loading}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition disabled:opacity-60"
        >
          {loading ? 'Updating...' : 'Leave Club'}
        </button>
      </div>
    );
  }

  if (membershipStatus === 'pending') {
    return (
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800">
          <Clock className="w-4 h-4" />
          Request Pending
        </span>
        <button
          type="button"
          onClick={handleWithdraw}
          disabled={loading}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition disabled:opacity-60"
        >
          {loading ? 'Cancelling...' : 'Cancel Request'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {membershipStatus === 'rejected' && (
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
          <XCircle className="w-3.5 h-3.5" />
          Previous request declined — you can re-apply below
        </div>
      )}

      {!showNoteForm ? (
        <button
          type="button"
          onClick={() => setShowNoteForm(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-800 shadow-sm transition"
        >
          <UserPlus className="w-4 h-4" />
          Join Club / Request Membership
        </button>
      ) : (
        <form onSubmit={handleJoin} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3 max-w-md">
          <label className="block text-xs font-bold text-slate-700">
            Why would you like to join {clubName}? (Optional)
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Share your skills, branch, or interest..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/15"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800 disabled:opacity-60 transition"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Submit Request
            </button>
            <button
              type="button"
              onClick={() => setShowNoteForm(false)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
