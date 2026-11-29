import { createAdminServiceClient } from '../../../lib/supabase';
import {
  AdminTransactionsClient,
  type AdminTransactionItem,
} from './AdminTransactionsClient';

export const revalidate = 0;

export default async function AdminTransactionsPage() {
  const serviceClient = createAdminServiceClient();

  const [{ data: transactions }, { data: clubs }] = await Promise.all([
    serviceClient
      .from('transactions')
      .select('*, clubs(name)')
      .order('date', { ascending: false }),
    serviceClient.from('clubs').select('id, name').order('name', { ascending: true }),
  ]);

  const txItems: AdminTransactionItem[] = (transactions || []).map((t) => ({
    id: t.id,
    club_id: t.club_id,
    club_name: (t.clubs as unknown as { name: string } | null)?.name || 'Unknown Club',
    type: t.type,
    amount: Number(t.amount),
    category: t.category || 'General',
    description: t.description,
    notes: t.notes,
    receipt_url: t.receipt_url,
    date: t.date,
  }));

  return <AdminTransactionsClient initialTransactions={txItems} clubs={clubs || []} />;
}
