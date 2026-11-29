import Link from 'next/link';
import { createAdminServiceClient } from '../../../lib/supabase';
import { ArrowRight, GraduationCap, ShieldCheck, Tag, UserCheck } from 'lucide-react';

export const revalidate = 0;

export default async function AdminUsersIndexPage() {
  const serviceClient = createAdminServiceClient();

  const [{ count: studentCount }, { count: coordCount }, { count: pendingCount }, { count: adminCount }] =
    await Promise.all([
      serviceClient.from('student_profiles').select('*', { count: 'exact', head: true }),
      serviceClient
        .from('coordinator_profiles')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'approved'),
      serviceClient
        .from('coordinator_profiles')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending'),
      serviceClient
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'admin'),
    ]);

  const sections = [
    {
      title: 'Student Directory',
      description: 'Browse enrolled students, inspect USN/branch details, and export rosters.',
      count: `${studentCount || 0} students`,
      href: '/users/all',
      icon: GraduationCap,
    },
    {
      title: 'Approved Coordinators',
      description: 'View active club presidents, vice presidents, treasurers, and core coordinators.',
      count: `${coordCount || 0} active (${pendingCount || 0} pending)`,
      href: '/users/coordinators',
      icon: UserCheck,
    },
    {
      title: 'Student Tags & Account Roles',
      description: 'Assign custom recognition tags and manage student/coordinator/admin roles.',
      count: `${adminCount || 0} platform admins`,
      href: '/users/tags',
      icon: Tag,
    },
    {
      title: 'Governance Audit Log',
      description: 'Review every role update, tag assignment, and coordinator decision.',
      count: 'Full audit trail',
      href: '/audit-logs',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Users &amp; Role Governance</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage campus student accounts, club coordinators, recognition tags, and access roles.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {sections.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.href}
              href={s.href}
              className="group bg-white border border-slate-200 hover:border-sky-300 rounded-2xl p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                    {s.count}
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 group-hover:text-sky-700 transition mt-0.5">
                    {s.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{s.description}</p>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-sky-700">
                <span>Open Section</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
