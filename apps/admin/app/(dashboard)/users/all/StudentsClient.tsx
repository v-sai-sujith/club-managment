'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { EmptyState } from '@repo/ui/empty-state';
import { exportToCsv } from '@repo/ui/export-utils';
import { useToast } from '@repo/ui/toast';
import { deleteUserGovAction, updateStudentTagsAction } from '../../../actions/governance';
import { Download, GraduationCap, Plus, Search, Tag, Trash2, X } from 'lucide-react';

export interface AdminStudentItem {
  user_id: string;
  name: string;
  college: string;
  year: number;
  phone: string;
  usn: string | null;
  branch: string | null;
  semester: number | null;
  tags: string[];
  email: string;
  role: 'student' | 'coordinator' | 'admin';
  created_at: string;
}

export function StudentsClient({ initialStudents }: { initialStudents: AdminStudentItem[] }) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();

  const [search, setSearch] = useState('');
  const [tagDrafts, setTagDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialStudents.filter((s) => {
      if (!q) return true;
      return `${s.name} ${s.email} ${s.usn || ''} ${s.branch || ''} ${s.college} ${s.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [initialStudents, search]);

  const handleAddTag = async (student: AdminStudentItem) => {
    const newTag = (tagDrafts[student.user_id] || '').trim();
    if (!newTag) return;
    setBusyId(student.user_id);
    const res = await updateStudentTagsAction(student.user_id, [...student.tags, newTag]);
    setBusyId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess(`Added tag "${newTag}" to ${student.name}.`);
      setTagDrafts((p) => ({ ...p, [student.user_id]: '' }));
      router.refresh();
    }
  };

  const handleRemoveTag = async (student: AdminStudentItem, tagToRemove: string) => {
    setBusyId(student.user_id);
    const res = await updateStudentTagsAction(
      student.user_id,
      student.tags.filter((t) => t !== tagToRemove)
    );
    setBusyId(null);
    if (res?.error) showError(res.error);
    else {
      showSuccess('Tag removed.');
      router.refresh();
    }
  };

  const handleDelete = async (student: AdminStudentItem) => {
    setBusyId(student.user_id);
    const res = await deleteUserGovAction(student.user_id);
    setBusyId(null);
    if (res?.error) showError(res.error);
    else {
      showSuccess(`Deleted student account ${student.name}.`);
      router.refresh();
    }
  };

  const handleExport = () => {
    const headers = ['Name', 'USN', 'Email', 'College', 'Branch', 'Year', 'Phone', 'Tags'];
    const rows = filtered.map((s) => [
      s.name,
      s.usn || '',
      s.email,
      s.college,
      s.branch || '',
      s.year,
      s.phone,
      s.tags.join('; '),
    ]);
    exportToCsv('students-directory.csv', headers, rows);
    showSuccess('Student directory exported.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Student Directory</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Inspect student profiles, assign recognition tags, or manage accounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/users/tags"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition"
          >
            <Tag className="w-3.5 h-3.5 text-sky-700" />
            Tags &amp; Roles Hub
          </Link>
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, USN, email, branch, or tag..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="w-6 h-6 text-sky-700" />}
          title="No matching student profiles"
          description="Registered students appear here with USN, department, and recognition tags."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-5">College &amp; Branch</th>
                  <th className="py-3.5 px-5">Tags</th>
                  <th className="py-3.5 px-5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr key={s.user_id} className="hover:bg-slate-50/70 transition align-top">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{s.name}</div>
                      <div className="text-xs text-slate-500">{s.email}</div>
                      {s.usn && (
                        <div className="font-mono text-[11px] font-semibold text-sky-700 mt-0.5">{s.usn}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600">
                      <div className="font-semibold text-slate-800">{s.college}</div>
                      <div>
                        Year {s.year}
                        {s.branch ? ` • ${s.branch}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex flex-wrap items-center gap-1.5 mb-2">
                        {s.tags.map((t) => (
                          <span
                            key={t}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-semibold"
                          >
                            {t}
                            <button
                              type="button"
                              disabled={busyId === s.user_id}
                              onClick={() => handleRemoveTag(s, t)}
                              className="hover:text-red-600"
                              aria-label={`Remove ${t}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5 max-w-xs">
                        <input
                          type="text"
                          value={tagDrafts[s.user_id] || ''}
                          onChange={(e) =>
                            setTagDrafts((p) => ({ ...p, [s.user_id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleAddTag(s);
                            }
                          }}
                          placeholder="Add tag..."
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={busyId === s.user_id}
                          onClick={() => handleAddTag(s)}
                          className="p-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white transition disabled:opacity-50"
                          aria-label="Add tag"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        disabled={busyId === s.user_id}
                        onClick={() => handleDelete(s)}
                        className="p-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 transition disabled:opacity-50"
                        aria-label={`Delete ${s.name}`}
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
