'use client';

import React, { useMemo, useState } from 'react';
import type { Json } from '@repo/supabase';
import { EmptyState } from '@repo/ui/empty-state';
import { exportToCsv } from '@repo/ui/export-utils';
import { useToast } from '@repo/ui/toast';
import { Download, Search, ShieldCheck } from 'lucide-react';

export interface AuditLogItem {
  id: string;
  adminEmail: string;
  action: string;
  targetTable: string;
  targetId: string;
  details: Json;
  timestamp: string;
}

export function AuditLogsClient({ logs }: { logs: AuditLogItem[] }) {
  const { success: showSuccess } = useToast();
  const [search, setSearch] = useState('');
  const [tableFilter, setTableFilter] = useState('all');

  const tables = useMemo(
    () => Array.from(new Set(logs.map((l) => l.targetTable))).sort(),
    [logs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (tableFilter !== 'all' && log.targetTable !== tableFilter) return false;
      if (!q) return true;
      const detailsStr = JSON.stringify(log.details || {});
      return `${log.adminEmail} ${log.action} ${log.targetTable} ${log.targetId} ${detailsStr}`
        .toLowerCase()
        .includes(q);
    });
  }, [logs, search, tableFilter]);

  const handleExport = () => {
    const headers = ['Timestamp', 'Admin Email', 'Action', 'Target Table', 'Target ID', 'Details'];
    const rows = filtered.map((l) => [
      l.timestamp,
      l.adminEmail,
      l.action,
      l.targetTable,
      l.targetId,
      JSON.stringify(l.details || {}),
    ]);
    exportToCsv('admin-audit-log.csv', headers, rows);
    showSuccess('Audit log exported to CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Governance Audit Log
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Immutable trail of every administrative governance action across clubs, coordinators, users, and finances.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition disabled:opacity-50 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          Export Log CSV
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by action, admin email, target ID, or metadata..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
          />
        </div>

        <select
          value={tableFilter}
          onChange={(e) => setTableFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs font-bold text-slate-700"
        >
          <option value="all">All Target Tables</option>
          {tables.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-6 h-6 text-sky-700" />}
          title="No audit log entries match your filter"
          description="Actions performed in the Admin Console are automatically captured here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Timestamp</th>
                  <th className="py-3.5 px-5">Admin</th>
                  <th className="py-3.5 px-5">Action</th>
                  <th className="py-3.5 px-5">Target</th>
                  <th className="py-3.5 px-5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition align-top">
                    <td className="py-3.5 px-5 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-semibold text-slate-800">{log.adminEmail}</td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-[11px] font-bold">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-xs">
                      <div className="font-bold text-slate-700">{log.targetTable}</div>
                      <div className="font-mono text-[11px] text-slate-400 truncate max-w-[140px]">
                        {log.targetId}
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <pre className="text-[11px] font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2 max-w-md overflow-x-auto">
                        {JSON.stringify(log.details || {}, null, 0)}
                      </pre>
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
