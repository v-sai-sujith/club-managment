import type { AdminAuditLogRow, ProfileRow } from '@repo/supabase';
import { createAdminServiceClient } from '../../lib/supabase';

export const revalidate = 0;

type AuditLogWithEmail = AdminAuditLogRow & {
  profiles: Pick<ProfileRow, 'email'> | null;
};

export default async function AdminDashboardPage() {
  const supabase = createAdminServiceClient();

  const { count: studentCount } = await supabase
    .from('student_profiles')
    .select('*', { count: 'exact', head: true });

  const { data: coordinators } = await supabase
    .from('coordinator_profiles')
    .select('status');

  const pendingCoordinators = (coordinators || []).filter((c) => c.status === 'pending').length;
  const approvedCoordinators = (coordinators || []).filter((c) => c.status === 'approved').length;
  const totalCoordinators = coordinators?.length || 0;

  const { count: clubCount } = await supabase
    .from('clubs')
    .select('*', { count: 'exact', head: true });

  const { count: eventCount } = await supabase
    .from('events')
    .select('*', { count: 'exact', head: true });

  const { count: regCount } = await supabase
    .from('registrations')
    .select('*', { count: 'exact', head: true });

  const { data: transactions } = await supabase
    .from('transactions')
    .select('amount, type');

  const totalIncome = (transactions || [])
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const totalExpense = (transactions || [])
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const netProfit = totalIncome - totalExpense;

  const { data: auditLogsData } = await supabase
    .from('admin_audit_log')
    .select('*, profiles(email)')
    .order('timestamp', { ascending: false })
    .limit(5);

  const auditLogs = (auditLogsData || []) as unknown as AuditLogWithEmail[];

  return (
    <div className="space-y-10 w-full">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Overview{' '}
          <span className="text-blue-600 underline decoration-blue-200 decoration-wavy underline-offset-8">
            Dashboard
          </span>
        </h1>
        <p className="text-slate-500 text-sm mt-2">Global platform metrics and live audit activities.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-panel p-6 rounded-2xl space-y-2">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Total Students</span>
          <h2 className="text-3xl font-black text-slate-800">{studentCount || 0}</h2>
          <p className="text-slate-500 text-xs">Registered profiles</p>
        </div>

        <div className="glass-panel p-6 rounded-2xl space-y-2">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Coordinators</span>
          <h2 className="text-3xl font-black text-slate-800">{totalCoordinators}</h2>
          <div className="flex gap-2 text-[10px] text-slate-500 font-semibold pt-1">
            <span className="text-emerald-600">{approvedCoordinators} Approved</span>
            <span className="text-amber-600">{pendingCoordinators} Pending</span>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl space-y-2">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Clubs &amp; Events</span>
          <h2 className="text-3xl font-black text-slate-800">
            {clubCount || 0} <span className="text-sm font-normal text-slate-500">/ {eventCount || 0} events</span>
          </h2>
          <p className="text-slate-500 text-xs">Active on platform</p>
        </div>

        <div className="glass-panel p-6 rounded-2xl space-y-2">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Registrations</span>
          <h2 className="text-3xl font-black text-slate-800">{regCount || 0}</h2>
          <p className="text-slate-500 text-xs">Pushed via BullMQ</p>
        </div>
      </div>

      {/* Financial Overview Card */}
      <div className="glass-panel p-8 rounded-3xl grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Combined Income</span>
          <h3 className="text-2xl font-extrabold text-emerald-600 mt-2">+${totalIncome.toFixed(2)}</h3>
        </div>
        <div>
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Combined Expenses</span>
          <h3 className="text-2xl font-extrabold text-red-600 mt-2">-${totalExpense.toFixed(2)}</h3>
        </div>
        <div className="border-t md:border-t-0 md:border-l border-slate-200/60 pt-6 md:pt-0 md:pl-8">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Net Platform Balance</span>
          <h3 className={`text-2xl font-black mt-2 ${netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            ${netProfit.toFixed(2)}
          </h3>
        </div>
      </div>

      {/* Live Admin Audit Log Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-800">Recent Admin Activity Logs</h2>
        <div className="glass-panel rounded-2xl overflow-hidden">
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-10">No admin actions recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-100">
                        {log.action}
                      </span>
                      <span className="text-slate-600">
                        on <strong className="text-slate-700">{log.target_table}</strong> (ID: {log.target_id.slice(0, 8)}...)
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">
                      Operator: {log.profiles?.email} | {new Date(log.timestamp).toLocaleString()}
                    </div>
                  </div>
                  <pre className="hidden md:block text-[10px] bg-slate-50 border border-slate-100 p-2 rounded max-w-xs overflow-x-auto text-slate-500">
                    {JSON.stringify(log.details)}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
