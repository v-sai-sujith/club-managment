/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@repo/ui/toast';
import { EmptyState } from '@repo/ui/empty-state';
import { reviewCoordinatorWithNotesAction } from '../../actions/governance';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Phone,
  Search,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';

export interface CoordinatorApplicationItem {
  user_id: string;
  name: string;
  college: string;
  phone: string;
  club_id: string;
  occupation: string;
  status: 'pending' | 'approved' | 'rejected';
  photo_url: string;
  proof_url: string;
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  club_name: string;
  email: string;
}

export function CoordinatorsReviewClient({
  initialApplications,
}: {
  initialApplications: CoordinatorApplicationItem[];
}) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();

  const [statusTab, setStatusTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [search, setSearch] = useState('');
  const [reviewTarget, setReviewTarget] = useState<{
    item: CoordinatorApplicationItem;
    decision: 'approved' | 'rejected';
  } | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const counts = useMemo(() => {
    const map = { pending: 0, approved: 0, rejected: 0, all: initialApplications.length };
    for (const app of initialApplications) {
      map[app.status] += 1;
    }
    return map;
  }, [initialApplications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialApplications.filter((app) => {
      if (statusTab !== 'all' && app.status !== statusTab) return false;
      if (!q) return true;
      return `${app.name} ${app.email} ${app.club_name} ${app.occupation} ${app.college}`
        .toLowerCase()
        .includes(q);
    });
  }, [initialApplications, statusTab, search]);

  const openDecisionModal = (item: CoordinatorApplicationItem, decision: 'approved' | 'rejected') => {
    setReviewTarget({ item, decision });
    setReviewNotes(item.review_notes || '');
  };

  const handleSubmitDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmitting(true);

    const res = await reviewCoordinatorWithNotesAction(
      reviewTarget.item.user_id,
      reviewTarget.decision,
      reviewNotes
    );
    setSubmitting(false);

    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess(
        reviewTarget.decision === 'approved'
          ? `${reviewTarget.item.name} approved as coordinator!`
          : `${reviewTarget.item.name} application rejected.`
      );
      setReviewTarget(null);
      setReviewNotes('');
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Coordinator Approvals &amp; Governance
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Verify identity photos, occupation proofs, and attach audit-logged review notes.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                statusTab === tab
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab} ({counts[tab]})
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, club, email..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="w-6 h-6 text-sky-700" />}
          title={`No ${statusTab === 'all' ? '' : statusTab} coordinator applications`}
          description="Incoming coordinator applications requiring admin verification appear in this queue."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((app) => (
            <div
              key={app.user_id}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {app.photo_url ? (
                      <img
                        src={app.photo_url}
                        alt={app.name}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 font-bold text-lg flex items-center justify-center shrink-0">
                        {app.name[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-slate-900 text-base truncate">{app.name}</h3>
                      <p className="text-xs text-slate-500 truncate">{app.email}</p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border shrink-0 ${
                      app.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : app.status === 'pending'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                    }`}
                  >
                    {app.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <div>
                    <div className="text-slate-400 font-semibold uppercase text-[10px]">Club &amp; Role</div>
                    <div className="font-bold text-slate-800 mt-0.5 flex items-center gap-1 capitalize">
                      <Building2 className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                      {app.club_name} &bull; {app.occupation.replace(/_/g, ' ')}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-semibold uppercase text-[10px]">Contact</div>
                    <div className="font-semibold text-slate-800 mt-0.5 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                      {app.phone}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-slate-400 font-semibold uppercase text-[10px]">Institution</div>
                    <div className="font-semibold text-slate-700 mt-0.5">{app.college}</div>
                  </div>
                </div>

                {app.review_notes && (
                  <div className="p-3 rounded-xl bg-sky-50/60 border border-sky-200 text-xs text-slate-700">
                    <span className="font-bold text-sky-800">Admin Note: </span>
                    {app.review_notes}
                  </div>
                )}
              </div>

              <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                {app.proof_url ? (
                  <a
                    href={app.proof_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-sky-700 transition"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Inspect Proof Doc
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-400">No proof uploaded</span>
                )}

                <div className="flex items-center gap-2">
                  {app.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => openDecisionModal(app, 'approved')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  )}
                  {app.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => openDecisionModal(app, 'rejected')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Decision Modal with Notes */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden">
            <div
              className={`px-6 py-4 text-white flex items-center justify-between ${
                reviewTarget.decision === 'approved' ? 'bg-sky-700' : 'bg-red-600'
              }`}
            >
              <h3 className="text-base font-extrabold">
                {reviewTarget.decision === 'approved'
                  ? 'Approve Coordinator Application'
                  : 'Decline Coordinator Application'}
              </h3>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitDecision} className="p-6 space-y-4">
              <div className="text-sm text-slate-700">
                Confirming <span className="font-bold">{reviewTarget.decision}</span> decision for{' '}
                <span className="font-bold text-slate-900">{reviewTarget.item.name}</span> (
                {reviewTarget.item.club_name}).
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Review Notes (visible to applicant &amp; saved in audit log)
                </label>
                <textarea
                  rows={3}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder={
                    reviewTarget.decision === 'approved'
                      ? 'Optional welcome or verification note...'
                      : 'Specify reason (e.g. unclear proof document)...'
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-5 py-2 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 ${
                    reviewTarget.decision === 'approved'
                      ? 'bg-sky-700 hover:bg-sky-800'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm {reviewTarget.decision === 'approved' ? 'Approval' : 'Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
