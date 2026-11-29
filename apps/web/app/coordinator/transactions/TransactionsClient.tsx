'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ClubRow, CoordinatorProfileRow, NotificationRow, TransactionRow } from '@repo/supabase';
import { AppShell, type ShellNavItem } from '../../components/AppShell';
import { createTransactionAction } from '../../actions/coordinator';
import { logoutAction } from '../../actions/auth';
import { EmptyState } from '@repo/ui/empty-state';
import { exportToCsv } from '@repo/ui/export-utils';
import { useToast } from '@repo/ui/toast';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Download,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Upload,
  Wallet,
} from 'lucide-react';

interface TransactionsClientProps {
  coordinator: CoordinatorProfileRow;
  userEmail: string;
  club: ClubRow | null;
  transactions: TransactionRow[];
  notifications: NotificationRow[];
}

const CATEGORIES = [
  'Event Sponsorship',
  'Registration Fees',
  'Equipment & Hardware',
  'Venue & Logistics',
  'Refreshments',
  'Prizes & Swag',
  'Marketing & Print',
  'General',
];

export function TransactionsClient({
  coordinator,
  userEmail,
  club,
  transactions,
  notifications,
}: TransactionsClientProps) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();

  const canWrite = coordinator.occupation === 'treasurer';

  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('General');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { totalIncome, totalExpense, netBalance, categoryTotals } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    const catMap: Record<string, { income: number; expense: number }> = {};

    for (const tx of transactions) {
      const amt = Number(tx.amount);
      const cat = tx.category || 'General';
      if (!catMap[cat]) catMap[cat] = { income: 0, expense: 0 };
      if (tx.type === 'income') {
        inc += amt;
        catMap[cat].income += amt;
      } else {
        exp += amt;
        catMap[cat].expense += amt;
      }
    }

    const breakdown = Object.entries(catMap)
      .map(([cat, vals]) => ({
        category: cat,
        income: vals.income,
        expense: vals.expense,
        total: vals.income + vals.expense,
      }))
      .sort((a, b) => b.total - a.total);

    return {
      totalIncome: inc,
      totalExpense: exp,
      netBalance: inc - exp,
      categoryTotals: breakdown,
    };
  }, [transactions]);

  const maxCategoryValue = Math.max(
    1,
    ...categoryTotals.map((c) => Math.max(c.income, c.expense))
  );

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && (tx.category || 'General') !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${tx.description} ${tx.category || ''} ${tx.notes || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [transactions, typeFilter, categoryFilter, search]);

  const navItems: ShellNavItem[] = [
    { id: 'overview', label: 'Overview', href: '/coordinator?tab=overview', icon: 'dashboard' },
    { id: 'events', label: 'Events Management', href: '/coordinator?tab=events', icon: 'events' },
    { id: 'attendance', label: 'Participants & Check-In', href: '/coordinator?tab=attendance', icon: 'registrations' },
    { id: 'members', label: 'Members & Requests', href: '/coordinator?tab=members', icon: 'members' },
    { id: 'announcements', label: 'Announcements', href: '/coordinator?tab=announcements', icon: 'announcements' },
    {
      id: 'transactions',
      label: 'Financial Ledger',
      href: '/coordinator/transactions',
      icon: 'transactions',
      active: true,
    },
    { id: 'profile', label: 'Coordinator Profile', href: '/coordinator?tab=profile', icon: 'profile' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      showError('Please enter a valid positive amount.');
      return;
    }

    setSubmitting(true);
    const fd = new FormData();
    fd.set('type', txType);
    fd.set('amount', amount);
    fd.set('category', category);
    fd.set('date', date ? new Date(date).toISOString() : new Date().toISOString());
    fd.set('description', description);
    fd.set('notes', notes);
    fd.set('receiptUrl', receiptUrl);
    if (receiptFile) fd.set('receiptFile', receiptFile);

    const res = await createTransactionAction(fd);
    setSubmitting(false);

    if (res?.error) {
      showError(res.error);
    } else {
      showSuccess('Transaction recorded in club ledger!');
      setAmount('');
      setDescription('');
      setNotes('');
      setReceiptUrl('');
      setReceiptFile(null);
      router.refresh();
    }
  };

  const handleExport = () => {
    const headers = ['Date', 'Type', 'Category', 'Amount ($)', 'Description', 'Notes', 'Receipt URL'];
    const rows = filteredTransactions.map((tx) => [
      new Date(tx.date).toISOString().slice(0, 10),
      tx.type,
      tx.category || 'General',
      Number(tx.amount).toFixed(2),
      tx.description,
      tx.notes || '',
      tx.receipt_url || '',
    ]);
    exportToCsv(`${club?.slug || 'club'}-financial-ledger.csv`, headers, rows);
    showSuccess('Financial ledger exported to CSV.');
  };

  return (
    <AppShell
      brandTitle="ClubPulse"
      brandSubtitle="Coordinator Portal"
      navItems={navItems}
      breadcrumbs={[
        { label: club?.name || 'Coordinator Portal', href: '/coordinator' },
        { label: 'Financial Ledger' },
      ]}
      user={{
        name: coordinator.name,
        email: userEmail,
        roleLabel: `${coordinator.occupation.replace(/_/g, ' ')} • ${club?.name || 'Club'}`,
        avatarUrl: coordinator.photo_url,
        profileHref: '/coordinator?tab=profile',
      }}
      notifications={notifications}
      onSignOut={logoutAction}
      headerActions={
        <div className="flex items-center gap-2">
          <Link
            href="/coordinator"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </Link>
          <button
            type="button"
            onClick={handleExport}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold transition disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
              <span>Net Club Balance</span>
              <Wallet className="w-4 h-4 text-sky-700" />
            </div>
            <div
              className={`text-3xl font-extrabold mt-2 ${
                netBalance >= 0 ? 'text-sky-700' : 'text-red-600'
              }`}
            >
              ${netBalance.toFixed(2)}
            </div>
            <p className="text-xs text-slate-500 mt-1">{transactions.length} recorded entries</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
              <span>Total Income</span>
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-3xl font-extrabold text-emerald-700 mt-2">+${totalIncome.toFixed(2)}</div>
            <p className="text-xs text-slate-500 mt-1">Sponsorships &amp; registration revenues</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
              <span>Total Expenses</span>
              <ArrowDownRight className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-3xl font-extrabold text-rose-700 mt-2">-${totalExpense.toFixed(2)}</div>
            <p className="text-xs text-slate-500 mt-1">Logistics, equipment &amp; event costs</p>
          </div>
        </div>

        {/* Category Breakdown + Record Form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* SVG Category Breakdown Chart */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Category Breakdown</h2>
                <p className="text-xs text-slate-500">Income vs. expenses across budget categories</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" /> Income
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-700" /> Expense
                </span>
              </div>
            </div>

            {categoryTotals.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                No financial transactions logged yet for category breakdown.
              </p>
            ) : (
              <div className="space-y-3 pt-2">
                {categoryTotals.map((item) => {
                  const incPct = Math.round((item.income / maxCategoryValue) * 100);
                  const expPct = Math.round((item.expense / maxCategoryValue) * 100);
                  return (
                    <div key={item.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{item.category}</span>
                        <span className="font-mono text-slate-600">
                          {item.income > 0 ? `+$${item.income.toFixed(0)} ` : ''}
                          {item.expense > 0 ? `-$${item.expense.toFixed(0)}` : ''}
                        </span>
                      </div>
                      <svg className="w-full h-3.5 rounded bg-slate-100" viewBox="0 0 100 10" preserveAspectRatio="none">
                        {incPct > 0 && (
                          <rect x="0" y="0" width={incPct} height="5" fill="#059669" rx="1" />
                        )}
                        {expPct > 0 && (
                          <rect x="0" y="5" width={expPct} height="5" fill="#0369a1" rx="1" />
                        )}
                      </svg>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Record Transaction Form */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900">Record Transaction</h2>
            {!canWrite ? (
              <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Read-Only View</p>
                  <p className="mt-1">
                    Only the approved club Treasurer can record new financial transactions. Your role:{' '}
                    <span className="font-semibold capitalize">{coordinator.occupation.replace(/_/g, ' ')}</span>.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5 mt-4">
                <div className="grid grid-cols-2 gap-2">
                  {(['income', 'expense'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTxType(t)}
                      className={`py-2 rounded-xl text-xs font-bold capitalize border transition ${
                        txType === t
                          ? t === 'income'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-sky-700 text-white border-sky-700'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Amount ($) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="150.00"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Description *
                  </label>
                  <input
                    type="text"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Workshop banner printing"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Notes (optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Vendor or invoice ref"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Receipt Attachment (Image/PDF)
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer text-xs font-semibold text-slate-700 transition">
                    <Upload className="w-3.5 h-3.5 text-sky-700" />
                    <span className="truncate">{receiptFile ? receiptFile.name : 'Upload receipt file...'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  {submitting ? 'Saving...' : 'Save Transaction'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Ledger Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-slate-900">Transaction Ledger</h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search entries..."
                  className="rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | 'income' | 'expense')}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="all">All Types</option>
                <option value="income">Income Only</option>
                <option value="expense">Expense Only</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="all">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<Wallet className="w-6 h-6 text-sky-700" />}
                title="No matching transactions"
                description="Transactions logged by the club treasurer will appear here with receipt links and CSV export."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Date</th>
                    <th className="py-3.5 px-5">Description &amp; Notes</th>
                    <th className="py-3.5 px-5">Category</th>
                    <th className="py-3.5 px-5">Receipt</th>
                    <th className="py-3.5 px-5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-5 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(tx.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">{tx.description}</div>
                        {tx.notes && <div className="text-xs text-slate-500 mt-0.5">{tx.notes}</div>}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
                          {tx.category || 'General'}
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
                            View Receipt
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-bold">
                        <span className={tx.type === 'income' ? 'text-emerald-700' : 'text-rose-700'}>
                          {tx.type === 'income' ? '+' : '-'}${Number(tx.amount).toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
