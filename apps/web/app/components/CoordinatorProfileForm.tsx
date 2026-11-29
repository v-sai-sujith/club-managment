/* eslint-disable @next/next/no-img-element */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateCoordinatorProfileAction } from '../actions/profile';
import { useToast } from '@repo/ui/toast';
import {
  User,
  BookOpen,
  Phone,
  ImageIcon,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';

interface CoordinatorProfileData {
  name: string;
  college: string;
  phone: string;
  photo_url: string;
  occupation?: string;
}

export function CoordinatorProfileForm({
  initialProfile,
}: {
  initialProfile: CoordinatorProfileData;
}) {
  const router = useRouter();
  const { success: showSuccessToast, error: showErrorToast } = useToast();

  const [formData, setFormData] = useState({
    name: initialProfile.name || '',
    college: initialProfile.college || '',
    phone: initialProfile.phone || '',
    photoUrl: initialProfile.photo_url || '',
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>(initialProfile.photo_url || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
    setSaved(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      const msg = 'Profile photo must be smaller than 5MB.';
      setError(msg);
      showErrorToast(msg);
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSaved(false);

    const payload = new FormData();
    payload.set('name', formData.name);
    payload.set('college', formData.college);
    payload.set('phone', formData.phone);
    payload.set('photoUrl', formData.photoUrl);
    if (photoFile) {
      payload.set('photoFile', photoFile);
    }

    try {
      const res = await updateCoordinatorProfileAction(payload);
      if (res?.error) {
        setError(res.error);
        showErrorToast(res.error);
      } else {
        setSaved(true);
        showSuccessToast('Coordinator profile updated successfully!');
        router.refresh();
      }
    } catch {
      const msg = 'An unexpected error occurred. Please try again.';
      setError(msg);
      showErrorToast(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
      <div className="pb-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900">Coordinator Profile</h3>
          <p className="text-xs text-slate-500 mt-1">
            Displayed on your club&apos;s public page and coordinator directory.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {photoPreview ? (
            <img
              src={photoPreview}
              alt={formData.name || 'Coordinator photo'}
              className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 font-bold text-lg flex items-center justify-center">
              {(formData.name || 'C')[0]?.toUpperCase()}
            </div>
          )}
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition">
            <Upload className="w-3.5 h-3.5 text-sky-700" />
            Upload Photo
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="hidden" />
          </label>
        </div>
      </div>

      {saved && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl flex items-center gap-2.5 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Your coordinator profile has been updated.</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2.5 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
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
              placeholder="e.g. Jane Smith"
              className="w-full bg-transparent border-0 pl-10 pr-4 py-2.5 text-sm focus:outline-none text-slate-900"
            />
          </div>
        </div>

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
              className="w-full bg-transparent border-0 pl-10 pr-4 py-2.5 text-sm focus:outline-none text-slate-900"
            />
          </div>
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
              className="w-full bg-transparent border-0 pl-10 pr-4 py-2.5 text-sm focus:outline-none text-slate-900"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="photoUrl" className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Profile Photo URL (optional if uploading)
          </label>
          <div className="relative flex items-center bg-white border border-slate-200 rounded-xl focus-within:ring-2 focus-within:ring-sky-600/20 focus-within:border-sky-600 transition">
            <ImageIcon className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="url"
              id="photoUrl"
              name="photoUrl"
              value={formData.photoUrl}
              onChange={(e) => {
                handleChange(e);
                if (!photoFile) setPhotoPreview(e.target.value);
              }}
              placeholder="https://example.com/avatar.jpg"
              className="w-full bg-transparent border-0 pl-10 pr-4 py-2.5 text-sm focus:outline-none text-slate-900"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 bg-sky-700 hover:bg-sky-800 text-white font-semibold rounded-xl text-sm transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving Profile...
            </>
          ) : (
            'Save Changes'
          )}
        </button>
      </form>
    </div>
  );
}
