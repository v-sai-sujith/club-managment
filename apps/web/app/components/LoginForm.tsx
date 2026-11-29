'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, Eye, EyeOff, ShieldCheck, AlertCircle, User, Building2 } from 'lucide-react';
import { loginAction } from '../actions/auth';
import { SubmitButton } from './SubmitButton';

interface LoginFormProps {
  feedbackMessage?: string;
  feedbackType?: string;
  defaultRole?: 'student' | 'coordinator';
}

export function LoginForm({ feedbackMessage, feedbackType, defaultRole = 'student' }: LoginFormProps) {
  const [role, setRole] = useState<'student' | 'coordinator'>(defaultRole);
  const isStudent = role === 'student';
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="w-full max-w-md mx-auto relative z-10">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-lg shadow-slate-200/50 p-7 sm:p-9 text-left">
        {/* Role Switcher */}
        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 mb-6">
          <button
            type="button"
            onClick={() => setRole('student')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition ${
              isStudent
                ? 'bg-white text-sky-700 shadow-sm border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Student
          </button>
          <button
            type="button"
            onClick={() => setRole('coordinator')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition ${
              !isStudent
                ? 'bg-white text-sky-700 shadow-sm border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Coordinator
          </button>
        </div>

        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {isStudent ? 'Student Sign In' : 'Coordinator Sign In'}
          </h1>
          <p className="text-slate-500 text-sm mt-1.5">
            {isStudent
              ? 'Access your event passes, club memberships, and certificates.'
              : 'Manage your club events, check-ins, members, and ledger.'}
          </p>
        </div>

        {feedbackMessage && (
          <div
            className={`p-3.5 rounded-xl text-xs sm:text-sm mb-5 flex items-start gap-2.5 ${
              feedbackType === 'warning'
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : feedbackType === 'error'
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-sky-50 text-sky-800 border border-sky-200'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{feedbackMessage}</span>
          </div>
        )}

        <form action={loginAction} className="space-y-4">
          <input type="hidden" name="role" value={role} />

          <div>
            <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              name="email"
              required
              placeholder="name@university.edu"
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                required
                placeholder="••••••••"
                className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <SubmitButton
            idleText={isStudent ? 'Sign In to Student Portal' : 'Sign In to Coordinator Portal'}
            pendingText="Signing In..."
            className="w-full py-3 bg-sky-700 hover:bg-sky-800 text-white rounded-xl font-bold text-sm transition shadow-sm"
          />
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs sm:text-sm text-slate-600">
          Don&apos;t have an account yet?{' '}
          <Link
            href={isStudent ? '/signup/student' : '/signup/coordinator'}
            className="text-sky-700 font-bold hover:text-sky-800 hover:underline ml-1"
          >
            {isStudent ? 'Create Student Profile' : 'Apply as Coordinator'}
          </Link>
        </div>
      </div>

      <div className="mt-6 text-center flex items-center justify-center gap-2 text-xs text-slate-500 font-medium">
        <ShieldCheck className="w-4 h-4 text-sky-700" />
        <span>Protected by Supabase row-level authentication</span>
      </div>
    </div>
  );
}
