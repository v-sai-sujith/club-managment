import type { Json } from '@repo/supabase';
import { createAdminServiceClient } from '../../../lib/supabase';
import { AuditLogsClient, type AuditLogItem } from './AuditLogsClient';

export const revalidate = 0;

export default async function AdminAuditLogsPage() {
  const serviceClient = createAdminServiceClient();

  const { data: logs } = await serviceClient
    .from('admin_audit_log')
    .select('id, admin_id, action, target_table, target_id, details, timestamp, profiles(email)')
    .order('timestamp', { ascending: false })
    .limit(200);

  const items: AuditLogItem[] = (logs || []).map((row) => ({
    id: row.id,
    adminEmail: (row.profiles as unknown as { email: string } | null)?.email || 'System / Admin',
    action: row.action,
    targetTable: row.target_table,
    targetId: row.target_id,
    details: row.details as Json,
    timestamp: row.timestamp,
  }));

  return <AuditLogsClient logs={items} />;
}
