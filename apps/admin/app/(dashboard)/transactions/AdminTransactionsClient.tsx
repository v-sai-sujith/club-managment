'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@repo/ui/empty-state';
import { exportToCsv } from '@repo/ui/export-utils';
import { useToast } from '@repo/ui/toast';
import { deleteTransactionGovAction } from '../../actions/governance';
import {
  ArrowDownRight,
  ArrowUpRight,
  DollarSign,
  Download,
  ExternalLink,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';

export interface AdminTransactionItem {
  id: string;
  club_id: string;
  club_name: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  notes: string | null;
  receipt_url: string | null;
  date: string;
}

export function AdminTransactionsClient({
  initialTransactions,
  clubs,
}: {
  initialTransactions: AdminTransactionItem[];
  clubs: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();

  const [clubId, setClubId] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialTransactions.filter((tx) => {
      if (clubId !== 'all' && tx.club_id !== clubId) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;

      const txDay = new Date(tx.date).toISOString().slice(0, 10);
      if (startDate && txDay < startDate) return false;
      if (endDate && txDay > endDate) return false;

      if (!q) return true;
      return `${tx.club_name} ${tx.description} ${tx.category} ${tx.notes || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [initialTransactions, clubId, typeFilter, startDate, endDate, search]);

  const { credits, debits, net } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') inc += tx.amount;
      else exp += tx.amount;
    }
    return { credits: inc, debits: exp, net: inc - exp };
  }, [filtered]);

  const handleExport = () => {
    const headers = ['Date', 'Club', 'Type (Credit/Debit)', 'Category', 'Amount ($)', 'Description', 'Notes', 'Receipt'];
    const rows = filtered.map((tx) => [
      new Date(tx.date).toISOString().slice(0, 10),
      tx.club_name,
      tx.type === 'income' ? 'Credit (Income)' : 'Debit (Expense)',
      tx.category,
      tx.amount.toFixed(2),
      tx.description,
      tx.notes || '',
      tx.receipt_url || '',
    ]);
    exportToCsv('global-club-transactions.csv', headers, rows);
    showSuccess('Global financial ledger exported to CSV.');
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    const res = await deleteTransactionGovAction(id);
    setBusyId(null);
    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess('Transaction deleted and audited.');
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Global Financial Oversight
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Inspect credits, debits, categories, and receipts across every campus organization.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition disabled:opacity-50 self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          Export Filtered CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Filtered Net Balance</span>
            <Wallet className="w-4 h-4 text-sky-700" />
          </div>
          <div className={`text-2xl font-extrabold mt-2 ${net >= 0 ? 'text-sky-700' : 'text-red-600'}`}>
            ${net.toFixed(2)}
          </div>
          <p className="text-xs text-slate-500 mt-1">{filtered.length} matching entries</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Total Credits (Income)</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-2">+${credits.toFixed(2)}</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Total Debits (Expense)</span>
            <ArrowDownRight className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700 mt-2">-${debits.toFixed(2)}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search club, description, category..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
          />
        </div>

        <select
          value={clubId}
          onChange={(e) => setClubId(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-800"
        >
          <option value="all">All Clubs</option>
          {clubs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | 'income' | 'expense')}
          className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-800"
        >
          <option value="all">All Types</option>
          <option value="income">Credits (Income)</option>
          <option value="expense">Debits (Expense)</option>
        </select>

        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-2 py-2 text-[11px] text-slate-800"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-2 py-2 text-[11px] text-slate-800"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<DollarSign className="w-6 h-6 text-sky-700" />}
          title="No transactions match your filters"
          description="Adjust the club, type, or date range criteria to inspect entries."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-5">Club</th>
                  <th className="py-3.5 px-5">Description</th>
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-5">Receipt</th>
                  <th className="py-3.5 px-5 text-right">Amount</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-5 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(tx.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-bold text-slate-900">{tx.club_name}</td>
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-slate-800 text-xs">{tx.description}</div>
                      {tx.notes && <div className="text-[11px] text-slate-500">{tx.notes}</div>}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700">
                        {tx.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-5">
                      {tx.receipt_url ? (
                        <a
                          href={tx.receipt_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"
                        >
                          View
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono text-xs font-bold">
                      <span className={tx.type === 'income' ? 'text-emerald-700' : 'text-rose-700'}>
                        {tx.type === 'income' ? '+' : '-'}${tx.amount.toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        disabled={busyId === tx.id}
                        onClick={() => handleDelete(tx.id)}
                        className="p-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 transition disabled:opacity-50"
                        aria-label="Delete transaction"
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
