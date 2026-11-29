/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { NotificationRow } from '@repo/supabase';
import { useToast } from '@repo/ui/toast';
import {
  Activity,
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  Compass,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  User,
  Users,
  X,
  CheckCheck,
  Award,
  Megaphone,
  QrCode,
} from 'lucide-react';
import { markAllNotificationsReadAction, markNotificationReadAction } from '../actions/notifications';

export type ShellIconName =
  | 'dashboard'
  | 'events'
  | 'clubs'
  | 'explore'
  | 'certificates'
  | 'profile'
  | 'registrations'
  | 'members'
  | 'announcements'
  | 'transactions'
  | 'scanner';

export interface ShellNavItem {
  id: string;
  label: string;
  href: string;
  icon: ShellIconName;
  badge?: string | number;
  active?: boolean;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface AppShellProps {
  brandTitle: string;
  brandSubtitle: string;
  navItems: ShellNavItem[];
  breadcrumbs: BreadcrumbItem[];
  user: {
    name: string;
    email?: string;
    roleLabel: string;
    avatarUrl?: string | null;
    profileHref: string;
  };
  notifications: NotificationRow[];
  onSignOut: () => Promise<void>;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

function renderIcon(name: ShellIconName, className: string) {
  switch (name) {
    case 'dashboard':
      return <LayoutDashboard className={className} />;
    case 'events':
      return <Calendar className={className} />;
    case 'clubs':
      return <Building2 className={className} />;
    case 'explore':
      return <Compass className={className} />;
    case 'certificates':
      return <Award className={className} />;
    case 'profile':
      return <User className={className} />;
    case 'registrations':
      return <FileSpreadsheet className={className} />;
    case 'members':
      return <Users className={className} />;
    case 'announcements':
      return <Megaphone className={className} />;
    case 'transactions':
      return <FileSpreadsheet className={className} />;
    case 'scanner':
      return <QrCode className={className} />;
    default:
      return <LayoutDashboard className={className} />;
  }
}

export function AppShell({
  brandTitle,
  brandSubtitle,
  navItems,
  breadcrumbs,
  user,
  notifications,
  onSignOut,
  headerActions,
  children,
}: AppShellProps) {
  const router = useRouter();
  const toast = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const initials =
    user.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'U';

  const handleMarkRead = async (n: NotificationRow) => {
    if (!n.is_read) {
      await markNotificationReadAction(n.id);
      router.refresh();
    }
    setBellOpen(false);
    if (n.link) {
      router.push(n.link);
    }
  };

  const handleMarkAllRead = async () => {
    const res = await markAllNotificationsReadAction();
    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success('All notifications marked as read');
      router.refresh();
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-700 text-white shadow-sm group-hover:bg-sky-800 transition">
              <Activity className="h-5 w-5 stroke-[2.4]" />
            </div>
            <div>
              <span className="block text-base font-extrabold tracking-tight text-slate-900 leading-none">
                {brandTitle}
              </span>
              <span className="mt-1 block text-[10px] font-bold uppercase tracking-wider text-sky-700">
                {brandSubtitle}
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 p-3">
          {navItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                item.active
                  ? 'bg-sky-50 text-sky-800 border border-sky-200 shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                {renderIcon(
                  item.icon,
                  `h-4 w-4 shrink-0 ${item.active ? 'text-sky-700' : 'text-slate-400'}`
                )}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && Number(item.badge) > 0 && (
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    item.active ? 'bg-sky-700 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-4 space-y-3">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 border border-slate-200/80 p-3">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="h-9 w-9 rounded-full object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-700 text-xs font-bold text-white">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-slate-900">{user.name}</p>
            <p className="truncate text-[11px] font-semibold text-sky-700 uppercase tracking-wider">
              {user.roleLabel}
            </p>
          </div>
        </div>
        <form action={onSignOut}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 shrink-0 border-r border-slate-200 bg-white sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full border-r border-slate-200 bg-white shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 md:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={`${crumb.label}-${idx}`}>
                    {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href}
                        className="font-medium text-slate-500 hover:text-sky-700 truncate transition"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        className={`truncate ${
                          isLast ? 'font-bold text-slate-900' : 'font-medium text-slate-500'
                        }`}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerActions}

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setBellOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-sky-700 transition"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-700 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Notifications ({unreadCount})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="py-8 text-center text-xs text-slate-500">
                        You&apos;re all caught up!
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleMarkRead(n)}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition ${
                            n.is_read ? 'bg-white' : 'bg-sky-50/50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900">{n.title}</p>
                            {!n.is_read && <span className="mt-1 h-2 w-2 rounded-full bg-sky-700 shrink-0" />}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{n.message}</p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {new Date(n.created_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setBellOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 hover:bg-slate-50 transition"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-7 w-7 rounded-lg object-cover border border-slate-200"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-700 text-[11px] font-bold text-white">
                    {initials}
                  </div>
                )}
                <span className="hidden sm:inline max-w-[120px] truncate text-xs font-semibold text-slate-800">
                  {user.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden py-1.5">
                  <div className="border-b border-slate-100 px-4 py-2.5">
                    <p className="truncate text-xs font-bold text-slate-900">{user.name}</p>
                    {user.email && <p className="truncate text-[11px] text-slate-500">{user.email}</p>}
                  </div>
                  <Link
                    href={user.profileHref}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-sky-700"
                  >
                    <User className="h-3.5 w-3.5" />
                    Profile Settings
                  </Link>
                  <Link
                    href="/clubs"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-sky-700"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    Browse Clubs
                  </Link>
                  <Link
                    href="/events"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-sky-700"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Events Hub
                  </Link>
                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <form action={onSignOut}>
                      <button
                        type="submit"
                        className="flex w-full items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
