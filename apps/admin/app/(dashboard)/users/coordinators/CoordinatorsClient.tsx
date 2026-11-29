/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@repo/ui/empty-state';
import { useToast } from '@repo/ui/toast';
import { deleteUserGovAction, updateUserRoleAction } from '../../../actions/governance';
import { Search, Trash2, UserCheck } from 'lucide-react';

export interface ApprovedCoordinatorRow {
  user_id: string;
  name: string;
  college: string;
  phone: string;
  occupation: string;
  photo_url: string;
  club_name: string;
  email: string;
  account_role: 'student' | 'coordinator' | 'admin';
}

export function CoordinatorsClient({
  initialCoordinators,
}: {
  initialCoordinators: ApprovedCoordinatorRow[];
}) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();

  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialCoordinators.filter((c) => {
      if (!q) return true;
      return `${c.name} ${c.email} ${c.club_name} ${c.occupation} ${c.college}`
        .toLowerCase()
        .includes(q);
    });
  }, [initialCoordinators, search]);

  const handleRoleChange = async (
    userId: string,
    role: 'student' | 'coordinator' | 'admin'
  ) => {
    setBusyId(userId);
    const res = await updateUserRoleAction(userId, role);
    setBusyId(null);
    if (res?.error) showError(res.error);
    else {
      showSuccess(`Updated account role to ${role}.`);
      router.refresh();
    }
  };

  const handleDelete = async (c: ApprovedCoordinatorRow) => {
    setBusyId(c.user_id);
    const res = await deleteUserGovAction(c.user_id);
    setBusyId(null);
    if (res?.error) showError(res.error);
    else {
      showSuccess(`Deleted coordinator account ${c.name}.`);
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Approved Coordinators Directory
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage active club leaders, platform account roles, and coordinator assignments.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search coordinator name, club, email, or occupation..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="w-6 h-6 text-sky-700" />}
          title="No approved coordinators found"
          description="Approved club leaders will appear here once vetted in the Coordinator Approvals queue."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Coordinator</th>
                  <th className="py-3.5 px-5">Club &amp; Occupation</th>
                  <th className="py-3.5 px-5">Contact</th>
                  <th className="py-3.5 px-5">Account Role</th>
                  <th className="py-3.5 px-5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.user_id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        {c.photo_url ? (
                          <img
                            src={c.photo_url}
                            alt={c.name}
                            className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {c.name[0]?.toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900">{c.name}</div>
                          <div className="text-xs text-slate-500">{c.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-xs">
                      <div className="font-bold text-slate-900">{c.club_name}</div>
                      <div className="text-sky-700 font-semibold capitalize">
                        {c.occupation.replace(/_/g, ' ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600">
                      <div>{c.phone}</div>
                      <div className="text-slate-400">{c.college}</div>
                    </td>
                    <td className="py-3.5 px-5">
                      <select
                        value={c.account_role}
                        disabled={busyId === c.user_id}
                        onChange={(e) =>
                          handleRoleChange(
                            c.user_id,
                            e.target.value as 'student' | 'coordinator' | 'admin'
                          )
                        }
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        <option value="coordinator">Coordinator</option>
                        <option value="student">Student</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        disabled={busyId === c.user_id}
                        onClick={() => handleDelete(c)}
                        className="p-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 transition disabled:opacity-50"
                        aria-label={`Delete ${c.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
