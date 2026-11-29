/* eslint-disable @next/next/no-img-element */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateStudentProfileAction } from '../actions/profile';
import { useToast } from '@repo/ui/toast';
import {
  User,
  BookOpen,
  GraduationCap,
  Phone,
  Hash,
  Layers,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface StudentProfileData {
  name: string;
  college: string;
  year: number;
  phone: string;
  usn?: string | null;
  branch?: string | null;
  semester?: number | null;
  avatar_url?: string | null;
}

export function StudentProfileForm({ initialProfile }: { initialProfile: StudentProfileData }) {
  const router = useRouter();
  const { success: showSuccessToast, error: showErrorToast } = useToast();

  const [formData, setFormData] = useState({
    name: initialProfile.name || '',
    college: initialProfile.college || '',
    year: String(initialProfile.year || '1'),
    phone: initialProfile.phone || '',
    usn: initialProfile.usn || '',
    branch: initialProfile.branch || '',
    semester: initialProfile.semester ? String(initialProfile.semester) : '',
    avatarUrl: initialProfile.avatar_url || '',
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>(initialProfile.avatar_url || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
    setSaved(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      const msg = 'Avatar image must be smaller than 5MB.';
      setError(msg);
      showErrorToast(msg);
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSaved(false);

    const payload = new FormData();
    payload.set('name', formData.name);
    payload.set('college', formData.college);
    payload.set('year', formData.year);
    payload.set('phone', formData.phone);
    payload.set('usn', formData.usn);
    payload.set('branch', formData.branch);
    payload.set('semester', formData.semester);
    payload.set('avatarUrl', formData.avatarUrl);
    if (avatarFile) {
      payload.set('avatarFile', avatarFile);
    }

    const res = await updateStudentProfileAction(payload);
    setLoading(false);

    if (res?.error) {
      setError(res.error);
      showErrorToast(res.error);
    } else {
      setSaved(true);
      showSuccessToast('Student profile updated successfully!');
      router.refresh();
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm max-w-2xl">
      <div className="mb-6 pb-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900">Student Profile &amp; Academic Details</h3>
          <p className="text-xs text-slate-500 mt-1">
            Used for event entry passes, club membership applications, and participation certificates.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {avatarPreview ? (
            <img
              src={avatarPreview}
              alt={formData.name || 'Student avatar'}
              className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 font-bold text-lg flex items-center justify-center">
              {(formData.name || 'S')[0]?.toUpperCase()}
            </div>
          )}
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition">
            <Upload className="w-3.5 h-3.5 text-sky-700" />
            Photo
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="hidden" />
          </label>
        </div>
      </div>

      {saved && (
        <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl flex items-center gap-2.5 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Your profile has been updated.</span>
        </div>
      )}

      {error && (
        <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2.5 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Full Name *
            </label>
            <div className="relative flex items-center bg-white border border-slate-200 rounded-xl focus-within:ring-2 focus-within:ring-sky-600/20 focus-within:border-sky-600 transition">
              <User className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                id="name"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Alex Johnson"
                className="w-full bg-transparent border-0 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none text-slate-900"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="usn" className="text-xs font-bold uppercase tracking-wider text-slate-500">
              USN / Roll Number
            </label>
            <div className="relative flex items-center bg-white border border-slate-200 rounded-xl focus-within:ring-2 focus-within:ring-sky-600/20 focus-within:border-sky-600 transition">
              <Hash className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                id="usn"
                name="usn"
                value={formData.usn}
                onChange={handleChange}
                placeholder="e.g. 1MS23CS045"
                className="w-full bg-transparent border-0 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none text-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="college" className="text-xs font-bold uppercase tracking-wider text-slate-500">
              College / School Name *
            </label>
            <div className="relative flex items-center bg-white border border-slate-200 rounded-xl focus-within:ring-2 focus-within:ring-sky-600/20 focus-within:border-sky-600 transition">
              <BookOpen className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                id="college"
                name="college"
                required
                value={formData.college}
                onChange={handleChange}
                placeholder="e.g. School of Engineering"
                className="w-full bg-transparent border-0 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none text-slate-900"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="branch" className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Branch / Department
            </label>
            <div className="relative flex items-center bg-white border border-slate-200 rounded-xl focus-within:ring-2 focus-within:ring-sky-600/20 focus-within:border-sky-600 transition">
              <Layers className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                id="branch"
                name="branch"
                value={formData.branch}
                onChange={handleChange}
                placeholder="e.g. Computer Science"
                className="w-full bg-transparent border-0 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none text-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="year" className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Academic Year *
            </label>
            <div className="relative flex items-center bg-white border border-slate-200 rounded-xl focus-within:ring-2 focus-within:ring-sky-600/20 focus-within:border-sky-600 transition">
              <GraduationCap className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
              <select
                id="year"
                name="year"
                required
                value={formData.year}
                onChange={handleChange}
                className="w-full bg-transparent border-0 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none text-slate-900"
              >
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
                <option value="5">5th Year+</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="semester" className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Semester
            </label>
            <select
              id="semester"
              name="semester"
              value={formData.semester}
              onChange={handleChange}
              className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 text-slate-900"
            >
              <option value="">Select semester</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="phone" className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Phone Number *
            </label>
            <div className="relative flex items-center bg-white border border-slate-200 rounded-xl focus-within:ring-2 focus-within:ring-sky-600/20 focus-within:border-sky-600 transition">
              <Phone className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="tel"
                id="phone"
                name="phone"
                required
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className="w-full bg-transparent border-0 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none text-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="avatarUrl" className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Avatar Image URL (optional if uploading)
          </label>
          <input
            type="url"
            id="avatarUrl"
            name="avatarUrl"
            value={formData.avatarUrl}
            onChange={(e) => {
              handleChange(e);
              if (!avatarFile) setAvatarPreview(e.target.value);
            }}
            placeholder="https://..."
            className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 text-slate-900"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto px-6 py-2.5 bg-sky-700 hover:bg-sky-800 text-white font-semibold rounded-xl text-sm transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving Profile...
              </>
            ) : (
              'Save Profile Changes'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
