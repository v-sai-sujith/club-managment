'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@repo/ui/empty-state';
import { useToast } from '@repo/ui/toast';
import { updateStudentTagsAction, updateUserRoleAction } from '../../../actions/governance';
import { Plus, Search, Shield, Tag, X } from 'lucide-react';

export interface UserRoleTagRow {
  id: string;
  email: string;
  role: 'student' | 'coordinator' | 'admin';
  hasStudentProfile: boolean;
  name: string;
  usn: string | null;
  branch: string | null;
  tags: string[];
}

const PRESET_TAGS = ['Honors', 'Volunteer', 'Club Lead', 'Scholar', 'Ambassador', 'Mentor'];

export function TagsClient({ initialUsers }: { initialUsers: UserRoleTagRow[] }) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'coordinator' | 'admin'>('all');
  const [draftTag, setDraftTag] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialUsers.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return `${u.name} ${u.email} ${u.usn || ''} ${u.branch || ''} ${u.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [initialUsers, search, roleFilter]);

  const handleRoleChange = async (user: UserRoleTagRow, nextRole: 'student' | 'coordinator' | 'admin') => {
    setBusyId(user.id);
    const res = await updateUserRoleAction(user.id, nextRole);
    setBusyId(null);
    if (res?.error) showError(res.error);
    else {
      showSuccess(`Updated ${user.email} role to ${nextRole}.`);
      router.refresh();
    }
  };

  const handleAddTag = async (user: UserRoleTagRow, value: string) => {
    const clean = value.trim();
    if (!clean) return;
    setBusyId(user.id);
    const res = await updateStudentTagsAction(user.id, [...user.tags, clean]);
    setBusyId(null);
    if (res?.error) showError(res.error);
    else {
      showSuccess(`Assigned tag "${clean}" to ${user.name}.`);
      setDraftTag((p) => ({ ...p, [user.id]: '' }));
      router.refresh();
    }
  };

  const handleRemoveTag = async (user: UserRoleTagRow, tagToRemove: string) => {
    setBusyId(user.id);
    const res = await updateStudentTagsAction(
      user.id,
      user.tags.filter((t) => t !== tagToRemove)
    );
    setBusyId(null);
    if (res?.error) showError(res.error);
    else {
      showSuccess('Tag removed.');
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Student Tags &amp; Access Roles
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage platform access roles and award student recognition badges/tags across campus.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search account email, student name, USN, or tag..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          {(['all', 'student', 'coordinator', 'admin'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                roleFilter === r
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Tag className="w-6 h-6 text-sky-700" />}
          title="No matching accounts"
          description="User accounts matching your search or role filter appear here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((user) => (
            <div
              key={user.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-slate-900 text-sm">{user.name}</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                      user.role === 'admin'
                        ? 'bg-sky-700 text-white border-sky-700'
                        : user.role === 'coordinator'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}
                  >
                    <Shield className="w-2.5 h-2.5" />
                    {user.role}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  {user.email}
                  {user.usn ? ` • ${user.usn}` : ''}
                  {user.branch ? ` • ${user.branch}` : ''}
                </div>
              </div>

              {user.hasStudentProfile ? (
                <div className="flex-1 lg:px-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {user.tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-xs font-semibold"
                      >
                        {t}
                        <button
                          type="button"
                          disabled={busyId === user.id}
                          onClick={() => handleRemoveTag(user, t)}
                          className="hover:text-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}

                    {PRESET_TAGS.filter((pt) => !user.tags.includes(pt))
                      .slice(0, 3)
                      .map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          disabled={busyId === user.id}
                          onClick={() => handleAddTag(user, preset)}
                          className="px-2 py-0.5 rounded-full border border-dashed border-slate-300 text-[11px] font-semibold text-slate-500 hover:border-sky-400 hover:text-sky-700 transition"
                        >
                          + {preset}
                        </button>
                      ))}
                  </div>

                  <div className="flex items-center gap-1.5 max-w-xs">
                    <input
                      type="text"
                      value={draftTag[user.id] || ''}
                      onChange={(e) => setDraftTag((p) => ({ ...p, [user.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleAddTag(user, draftTag[user.id] || '');
                        }
                      }}
                      placeholder="Custom tag..."
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={busyId === user.id}
                      onClick={() => handleAddTag(user, draftTag[user.id] || '')}
                      className="p-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white transition disabled:opacity-50"
                      aria-label="Add custom tag"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-400 italic lg:px-4">Non-student profile</div>
              )}

              <div className="flex items-center gap-2 shrink-0">
                <label className="text-[11px] font-bold uppercase text-slate-400">Role</label>
                <select
                  value={user.role}
                  disabled={busyId === user.id}
                  onChange={(e) =>
                    handleRoleChange(user, e.target.value as 'student' | 'coordinator' | 'admin')
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-sky-600 focus:outline-none"
                >
                  <option value="student">Student</option>
                  <option value="coordinator">Coordinator</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
