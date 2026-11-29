import { redirect } from 'next/navigation';
import { createAdminServiceClient, createServerSideClient, isSupabaseConfigured } from '../../lib/supabase';
import { AdminShell } from '../components/AdminShell';

export const revalidate = 0;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    redirect('/login');
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const serviceClient = createAdminServiceClient();
  const [{ data: profile }, { data: pendingCoords }] = await Promise.all([
    serviceClient.from('profiles').select('role, email').eq('id', user.id).maybeSingle(),
    serviceClient
      .from('coordinator_profiles')
      .select('user_id, name, occupation, clubs(name)')
      .eq('status', 'pending')
      .order('name', { ascending: true })
      .limit(10),
  ]);

  if (!profile || profile.role !== 'admin') {
    redirect('/login?error=Unauthorized%20admin%20access');
  }

  const pendingList = (pendingCoords || []).map((c) => ({
    user_id: c.user_id,
    name: c.name,
    occupation: c.occupation,
    club_name: (c.clubs as unknown as { name: string } | null)?.name || 'Campus Club',
  }));

  return (
    <AdminShell
      adminEmail={profile.email || user.email || 'admin@clubpulse.app'}
      pendingCoordinators={pendingList}
    >
      {children}
    </AdminShell>
  );
}
