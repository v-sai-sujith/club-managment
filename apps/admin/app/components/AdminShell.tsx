'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { adminLogoutAction } from '../actions/admin';
import {
  Activity,
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  DollarSign,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Tag,
  UserCheck,
  Users,
  X,
} from 'lucide-react';

interface PendingCoordPreview {
  user_id: string;
  name: string;
  occupation: string;
  club_name: string;
}

interface AdminShellProps {
  adminEmail: string;
  pendingCoordinators: PendingCoordPreview[];
  children: React.ReactNode;
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Executive Analytics',
  '/coordinators': 'Coordinator Approvals',
  '/clubs': 'Clubs Governance',
  '/events': 'Campus Events',
  '/registrations': 'Event Registrations',
  '/transactions': 'Financial Oversight',
  '/users': 'Users & Governance',
  '/users/all': 'Student Directory',
  '/users/coordinators': 'Approved Coordinators',
  '/users/tags': 'Student Tags & Roles',
  '/audit-logs': 'Governance Audit Log',
};

export function AdminShell({
  adminEmail,
  pendingCoordinators,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const navItems = [
    { href: '/', label: 'Executive Overview', icon: LayoutDashboard },
    {
      href: '/coordinators',
      label: 'Coordinator Approvals',
      icon: UserCheck,
      badge: pendingCoordinators.length || undefined,
    },
    { href: '/clubs', label: 'Clubs Governance', icon: Building2 },
    { href: '/events', label: 'Campus Events', icon: Calendar },
    { href: '/registrations', label: 'Registrations', icon: ClipboardList },
    { href: '/transactions', label: 'Financial Oversight', icon: DollarSign },
    { href: '/users', label: 'Users & Roles', icon: Users },
    { href: '/users/tags', label: 'Student Tags & Roles', icon: Tag },
    { href: '/audit-logs', label: 'Governance Audit Log', icon: ShieldCheck },
  ];

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/users') return pathname === '/users' || pathname === '/users/all' || pathname === '/users/coordinators';
    return pathname.startsWith(href);
  };

  const pageTitle = ROUTE_TITLES[pathname] || 'Admin Console';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-sky-700 text-white flex items-center justify-center shadow-sm">
            <Activity className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-extrabold text-slate-900 tracking-tight">
              Club<span className="text-sky-700">Pulse</span>
            </div>
            <div className="text-[11px] font-semibold text-slate-500">Admin Console</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close navigation drawer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3.5 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                active
                  ? 'bg-sky-700 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-sky-50 hover:text-sky-800'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-3.5 border-t border-slate-200 bg-slate-50/70">
        <form action={adminLogoutAction}>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-slate-700 hover:text-red-700 text-xs font-bold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
              <Link href="/" className="text-slate-500 hover:text-sky-700 font-medium">
                Admin
              </Link>
              {pathname !== '/' && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-bold text-slate-900 truncate">{pageTitle}</span>
                </>
              )}
              {pathname === '/' && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-bold text-slate-900">Executive Analytics</span>
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Notification Bell for Pending Approvals */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition"
                aria-label="Pending approval alerts"
              >
                <Bell className="w-4 h-4" />
                {pendingCoordinators.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {pendingCoordinators.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      Pending Coordinator Approvals ({pendingCoordinators.length})
                    </span>
                    <Link
                      href="/coordinators"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-sky-700 hover:underline"
                    >
                      Review all
                    </Link>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {pendingCoordinators.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500">
                        All coordinator applications reviewed.
                      </div>
                    ) : (
                      pendingCoordinators.map((c) => (
                        <Link
                          key={c.user_id}
                          href="/coordinators"
                          onClick={() => setNotifOpen(false)}
                          className="block px-4 py-3 hover:bg-sky-50/60 transition"
                        >
                          <p className="text-xs font-bold text-slate-900">{c.name}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5 capitalize">
                            {c.occupation.replace(/_/g, ' ')} &bull; {c.club_name}
                          </p>
                        </Link>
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
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition"
              >
                <div className="w-7 h-7 rounded-lg bg-sky-700 text-white text-xs font-bold flex items-center justify-center">
                  {(adminEmail[0] || 'A').toUpperCase()}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-bold text-slate-900 max-w-[140px] truncate">
                    {adminEmail || 'Administrator'}
                  </div>
                  <div className="text-[10px] text-sky-700 font-semibold">Super Admin</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl z-40 py-2">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <div className="text-xs font-bold text-slate-900 truncate">{adminEmail}</div>
                    <div className="text-[11px] text-slate-500">Platform Governance</div>
                  </div>
                  <Link
                    href="/audit-logs"
                    onClick={() => setProfileOpen(false)}
                    className="block px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Governance Audit Log
                  </Link>
                  <form action={adminLogoutAction}>
                    <button
                      type="submit"
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Sign Out
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
