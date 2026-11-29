import { redirect } from 'next/navigation';
import { getCurrentSessionContext } from '../../lib/queries';

export const revalidate = 0;

export default async function DashboardRedirectPage() {
  const session = await getCurrentSessionContext();
  if (!session) redirect('/login');
  if (session.role === 'coordinator') redirect('/coordinator');
  redirect('/student');
}
