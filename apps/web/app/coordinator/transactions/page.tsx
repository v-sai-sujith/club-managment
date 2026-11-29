import { redirect } from 'next/navigation';
import type { ClubRow, CoordinatorProfileRow } from '@repo/supabase';
import { createServerSideClient, createServiceClient } from '../../../lib/supabase';
import { getUserNotifications } from '../../../lib/queries';
import { TransactionsClient } from './TransactionsClient';

export const revalidate = 0;

export default async function CoordinatorTransactionsPage() {
  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const serviceClient = createServiceClient();
  const { data: coord } = await serviceClient
    .from('coordinator_profiles')
    .select('*, clubs(*)')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!coord || coord.status !== 'approved') {
    redirect('/coordinator');
  }

  const coordinator = coord as CoordinatorProfileRow & { clubs: ClubRow | null };

  const [{ data: transactions }, notifications] = await Promise.all([
    serviceClient
      .from('transactions')
      .select('*')
      .eq('club_id', coordinator.club_id)
      .order('date', { ascending: false }),
    getUserNotifications(user.id),
  ]);

  return (
    <TransactionsClient
      coordinator={coordinator}
      userEmail={user.email || ''}
      club={coordinator.clubs}
      transactions={transactions || []}
      notifications={notifications}
    />
  );
}
