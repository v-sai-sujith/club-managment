import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { Database } from './database.types';

export * from './database.types';

export type Tables = Database['public']['Tables'];
export type ClubRow = Tables['clubs']['Row'];
export type EventRow = Tables['events']['Row'];
export type ProfileRow = Tables['profiles']['Row'];
export type StudentProfileRow = Tables['student_profiles']['Row'];
export type CoordinatorProfileRow = Tables['coordinator_profiles']['Row'];
export type RegistrationRow = Tables['registrations']['Row'];
export type TransactionRow = Tables['transactions']['Row'];
export type AdminAuditLogRow = Tables['admin_audit_log']['Row'];

export const createClient = (url: string, anonKey: string) => {
  if (!url || !anonKey) {
    throw new Error('Supabase URL and Anon Key must be provided');
  }
  return createSupabaseClient<Database>(url, anonKey);
};

export const createServiceClient = (url: string, serviceRoleKey: string) => {
  if (!url || !serviceRoleKey) {
    throw new Error('Supabase URL and Service Role Key must be provided');
  }
  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
};
