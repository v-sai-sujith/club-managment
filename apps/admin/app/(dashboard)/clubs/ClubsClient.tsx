/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ClubRow } from '@repo/supabase';
import { useToast } from '@repo/ui/toast';
import { EmptyState } from '@repo/ui/empty-state';
import {
  archiveClubAction,
  createClubGovAction,
  updateClubGovAction,
} from '../../actions/governance';
import { deleteClubAction } from '../../actions/admin';
import {
  Archive,
  ArchiveRestore,
  Building2,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

interface ClubsClientProps {
  initialClubs: ClubRow[];
  eventCounts: Record<string, number>;
  coordCounts: Record<string, number>;
}

const DEFAULT_CATEGORIES = [
  'Sports',
  'Technical / Coding',
  'Entrepreneurship & Innovation',
  'Arts & Culture',
  'Technical',
  'Cultural',
  'Arts & Media',
  'Social Impact',
  'General',
];

export function ClubsClient({ initialClubs, eventCounts, coordCounts }: ClubsClientProps) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClub, setEditingClub] = useState<ClubRow | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formState, setFormState] = useState({
    name: '',
    slug: '',
    category: 'Technical',
    description: '',
    eligibilityCriteria: 'Open to all full-time enrolled students.',
    logoUrl: '',
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialClubs.filter((c) => {
      const archived = Boolean(c.is_archived);
      if (statusFilter === 'active' && archived) return false;
      if (statusFilter === 'archived' && !archived) return false;
      if (!q) return true;
      return `${c.name} ${c.category || ''} ${c.description}`.toLowerCase().includes(q);
    });
  }, [initialClubs, search, statusFilter]);

  const openCreateModal = () => {
    setEditingClub(null);
    setLogoFile(null);
    setLogoPreview('');
    setFormState({
      name: '',
      slug: '',
      category: 'Technical',
      description: '',
      eligibilityCriteria: 'Open to all full-time enrolled students.',
      logoUrl: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (club: ClubRow) => {
    setEditingClub(club);
    setLogoFile(null);
    setLogoPreview(club.logo_url || '');
    setFormState({
      name: club.name,
      slug: club.slug || '',
      category: club.category || 'General',
      description: club.description,
      eligibilityCriteria: club.eligibility_criteria,
      logoUrl: club.logo_url || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const fd = new FormData();
    fd.set('name', formState.name);
    fd.set('slug', formState.slug);
    fd.set('category', formState.category);
    fd.set('description', formState.description);
    fd.set('eligibilityCriteria', formState.eligibilityCriteria);
    fd.set('logoUrl', formState.logoUrl);
    if (logoFile) fd.set('logoFile', logoFile);

    const res = editingClub
      ? await updateClubGovAction(editingClub.id, fd)
      : await createClubGovAction(fd);

    setSubmitting(false);

    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess(editingClub ? 'Club updated successfully!' : 'New club created!');
      setModalOpen(false);
      router.refresh();
    }
  };

  const handleArchiveToggle = async (club: ClubRow) => {
    setBusyId(club.id);
    const nextArchived = !club.is_archived;
    const res = await archiveClubAction(club.id, nextArchived);
    setBusyId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess(nextArchived ? `${club.name} archived.` : `${club.name} restored to active.`);
      router.refresh();
    }
  };

  const handleDelete = async (club: ClubRow) => {
    setBusyId(club.id);
    const res = await deleteClubAction(club.id);
    setBusyId(null);
    setConfirmDeleteId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess(`${club.name} deleted permanently.`);
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Clubs Governance</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create, categorize, edit, or archive official campus student organizations.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add New Club
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clubs by name, category, or description..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          {(['active', 'archived', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                statusFilter === tab
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-6 h-6 text-sky-700" />}
          title="No clubs found"
          description="Try switching filter tabs or create a new campus organization."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((club) => {
            const archived = Boolean(club.is_archived);
            return (
              <div
                key={club.id}
                className={`bg-white border rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 ${
                  archived ? 'border-slate-200 opacity-75' : 'border-slate-200 hover:border-sky-300 transition'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3.5">
                    <img
                      src={club.logo_url}
                      alt={club.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-sky-50 text-sky-700 border border-sky-200">
                          {club.category || 'General'}
                        </span>
                        {archived && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200">
                            Archived
                          </span>
                        )}
                      </div>
                      <h3 className="font-extrabold text-slate-900 text-base mt-1 truncate">
                        {club.name}
                      </h3>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{club.description}</p>

                  <div className="text-xs text-slate-500 flex items-center gap-3 pt-1">
                    <span>{eventCounts[club.id] || 0} events</span>
                    <span>&bull;</span>
                    <span>{coordCounts[club.id] || 0} coordinators</span>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(club)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-sky-700" />
                    Edit
                  </button>

                  <button
                    type="button"
                    disabled={busyId === club.id}
                    onClick={() => handleArchiveToggle(club)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition disabled:opacity-50"
                  >
                    {archived ? (
                      <>
                        <ArchiveRestore className="w-3.5 h-3.5 text-emerald-600" />
                        Restore
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5 text-amber-600" />
                        Archive
                      </>
                    )}
                  </button>

                  {confirmDeleteId === club.id ? (
                    <div className="flex items-center gap-1 ml-auto">
                      <button
                        type="button"
                        disabled={busyId === club.id}
                        onClick={() => handleDelete(club)}
                        className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(club.id)}
                      className="p-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 ml-auto transition"
                      aria-label={`Delete ${club.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden my-8">
            <div className="bg-sky-700 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                {editingClub ? `Edit Club: ${editingClub.name}` : 'Register New Campus Club'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Club Name *
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Robotics & Autonomous Systems Club"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Category
                  </label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState((p) => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  >
                    {DEFAULT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    URL Slug (auto if blank)
                  </label>
                  <input
                    type="text"
                    value={formState.slug}
                    onChange={(e) => setFormState((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="robotics-club"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={formState.description}
                  onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Membership Eligibility Criteria *
                </label>
                <textarea
                  required
                  rows={2}
                  value={formState.eligibilityCriteria}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, eligibilityCriteria: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Logo Upload
                  </label>
                  <label className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer text-xs font-semibold text-slate-700">
                    <Upload className="w-4 h-4 text-sky-700" />
                    <span className="truncate">{logoFile ? logoFile.name : 'Choose logo...'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setLogoFile(f);
                        setLogoPreview(URL.createObjectURL(f));
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Or Logo URL
                  </label>
                  <input
                    type="url"
                    value={formState.logoUrl}
                    onChange={(e) => {
                      setFormState((p) => ({ ...p, logoUrl: e.target.value }));
                      if (!logoFile) setLogoPreview(e.target.value);
                    }}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              {logoPreview && (
                <div className="flex items-center gap-3">
                  <img
                    src={logoPreview}
                    alt="Preview"
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                  />
                  <span className="text-xs text-slate-500">Logo preview</span>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingClub ? 'Save Changes' : 'Create Club'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
