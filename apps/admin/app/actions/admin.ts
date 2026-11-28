'use server';

import { getRedisConnection, invalidateCache } from '@repo/redis';
import type { Database, Json } from '@repo/supabase';
import { createAdminServiceClient, createServerSideClient, isSupabaseConfigured } from '../../lib/supabase';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

type AdminClient = ReturnType<typeof createAdminServiceClient>;

async function invalidateSharedCache(patternOrKey: string) {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return;
  const redis = getRedisConnection(redisUrl);
  try {
    await invalidateCache(redis, patternOrKey);
  } catch (err) {
    console.warn('Failed to invalidate shared cache:', err);
  } finally {
    redis.disconnect();
  }
}

async function requireAdmin() {
  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const adminClient = createAdminServiceClient();
  const { data: profile } = await adminClient
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'admin') {
    return null;
  }

  return { admin: user, adminClient };
}

async function uploadFile(
  supabase: AdminClient,
  bucket: string,
  path: string,
  file: File
): Promise<string> {
  if (file.size === 0) {
    throw new Error('Uploaded file cannot be empty.');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File ${file.name} exceeds the 5MB size limit.`);
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new Error(
      `File type ${file.type} is not allowed. Only JPEG, PNG, WEBP, and PDF are supported.`
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = new Uint8Array(arrayBuffer);

  const { data, error } = await supabase.storage.from(bucket).upload(path, buffer, {
    contentType: file.type,
    upsert: true,
  });

  let finalPath = path;

  if (error) {
    if (error.message.includes('Bucket not found') || error.message.includes('not found')) {
      await supabase.storage.createBucket(bucket, { public: true });
      const retry = await supabase.storage.from(bucket).upload(path, buffer, {
        contentType: file.type,
        upsert: true,
      });

      if (retry.error) {
        throw new Error(`Failed to upload file after creating bucket: ${retry.error.message}`);
      }

      finalPath = retry.data?.path || path;
    } else {
      console.error('Storage upload error:', error);
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  } else if (data) {
    finalPath = data.path;
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(finalPath);
  return publicUrl;
}

async function logAdminAction(
  supabase: AdminClient,
  adminId: string,
  action: string,
  table: string,
  targetId: string,
  details: Json
) {
  await supabase.from('admin_audit_log').insert({
    admin_id: adminId,
    action,
    target_table: table,
    target_id: targetId,
    details,
  });
}

// Admin login action
export async function adminLoginAction(formData: FormData): Promise<void> {
  const email = (formData.get('email') as string)?.trim().toLowerCase();
  const password = formData.get('password') as string;

  if (!email || !password) {
    redirect('/login?error=Email+and+password+are+required.');
  }

  if (!isSupabaseConfigured()) {
    redirect(
      `/login?error=${encodeURIComponent(
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY to .env and restart the server.'
      )}`
    );
  }

  const supabase = await createServerSideClient();

  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError || !authData.user) {
    const msg = encodeURIComponent(authError?.message || 'Invalid credentials');
    redirect(`/login?error=${msg}`);
  }

  const user = authData.user;
  const adminClient = createAdminServiceClient();
  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profileError || !profile || profile.role !== 'admin') {
    await supabase.auth.signOut();
    redirect('/login?error=not_authorized');
  }

  redirect('/');
}

// Admin logout action
export async function adminLogoutAction(): Promise<void> {
  const supabase = await createServerSideClient();
  await supabase.auth.signOut();
  redirect('/login');
}

// Coordinator approvals
export async function approveCoordinatorAction(coordUserId: string) {
  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    const { error } = await adminClient
      .from('coordinator_profiles')
      .update({ status: 'approved' })
      .eq('user_id', coordUserId);

    if (error) throw error;

    await logAdminAction(
      adminClient,
      admin.id,
      'APPROVE_COORDINATOR',
      'coordinator_profiles',
      coordUserId,
      { status: 'approved' }
    );

    revalidatePath('/coordinators');
    revalidatePath('/users/coordinators');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to approve coordinator.' };
  }
}

export async function rejectCoordinatorAction(coordUserId: string) {
  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    const { error } = await adminClient
      .from('coordinator_profiles')
      .update({ status: 'rejected' })
      .eq('user_id', coordUserId);

    if (error) throw error;

    await logAdminAction(
      adminClient,
      admin.id,
      'REJECT_COORDINATOR',
      'coordinator_profiles',
      coordUserId,
      { status: 'rejected' }
    );

    revalidatePath('/coordinators');
    revalidatePath('/users/coordinators');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to reject coordinator.' };
  }
}

interface UserProfileUpdates {
  role?: Database['public']['Tables']['profiles']['Row']['role'];
  type?: 'student' | 'coordinator';
  name?: string;
  college?: string;
  year?: string | number;
  phone?: string;
  club_id?: string;
  occupation?: Database['public']['Tables']['coordinator_profiles']['Row']['occupation'];
  status?: Database['public']['Tables']['coordinator_profiles']['Row']['status'];
}

// User Profile Management
export async function updateUserProfileAction(userId: string, updates: UserProfileUpdates) {
  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    if (updates.role) {
      const { error } = await adminClient
        .from('profiles')
        .update({ role: updates.role })
        .eq('id', userId);
      if (error) throw error;
    }

    if (updates.type === 'student') {
      const yearNum = typeof updates.year === 'number' ? updates.year : parseInt(String(updates.year), 10);
      const { error } = await adminClient
        .from('student_profiles')
        .update({
          name: updates.name,
          college: updates.college,
          year: yearNum,
          phone: updates.phone,
        })
        .eq('user_id', userId);
      if (error) throw error;
    }

    if (updates.type === 'coordinator') {
      const { error } = await adminClient
        .from('coordinator_profiles')
        .update({
          name: updates.name,
          college: updates.college,
          phone: updates.phone,
          club_id: updates.club_id,
          occupation: updates.occupation,
          status: updates.status,
        })
        .eq('user_id', userId);
      if (error) throw error;
    }

    await logAdminAction(
      adminClient,
      admin.id,
      'UPDATE_USER_PROFILE',
      'profiles',
      userId,
      updates as unknown as Json
    );

    revalidatePath('/users');
    revalidatePath('/users/all');
    revalidatePath('/users/coordinators');
    revalidatePath('/users/tags');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to update user.' };
  }
}

export async function deleteUserAction(userId: string) {
  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    const { error: authError } = await adminClient.auth.admin.deleteUser(userId);
    if (authError) throw authError;

    await logAdminAction(adminClient, admin.id, 'DELETE_USER', 'profiles', userId, { deleted: true });

    revalidatePath('/users');
    revalidatePath('/users/all');
    revalidatePath('/users/coordinators');
    revalidatePath('/users/tags');
    revalidatePath('/coordinators');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to delete user.' };
  }
}

// Club Management
export async function createClubAction(formData: FormData) {
  const name = (formData.get('name') as string)?.trim();
  const description = (formData.get('description') as string)?.trim();
  const logoFile = formData.get('logoFile') as File | null;
  const eligibility = (formData.get('eligibilityCriteria') as string)?.trim();

  if (!name || !description || !logoFile || !eligibility) {
    return { error: 'All fields are required' };
  }

  if (logoFile.size === 0) {
    return { error: 'Logo file is required' };
  }

  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    const logoUrl = await uploadFile(
      adminClient,
      'club-logos',
      `logos/${Date.now()}_${logoFile.name}`,
      logoFile
    );

    const { data: club, error } = await adminClient
      .from('clubs')
      .insert({
        name,
        description,
        logo_url: logoUrl,
        eligibility_criteria: eligibility,
      })
      .select()
      .single();

    if (error) throw error;

    await logAdminAction(adminClient, admin.id, 'CREATE_CLUB', 'clubs', club.id, club as unknown as Json);
    await invalidateSharedCache('clubs:list');

    revalidatePath('/clubs');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to create club.' };
  }
}

export async function updateClubAction(clubId: string, formData: FormData) {
  const name = (formData.get('name') as string)?.trim();
  const description = (formData.get('description') as string)?.trim();
  const logoFile = formData.get('logoFile') as File | null;
  const eligibility = (formData.get('eligibilityCriteria') as string)?.trim();

  if (!name || !description || !eligibility) {
    return { error: 'Name, description, and eligibility criteria are required.' };
  }

  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    const updatePayload: Database['public']['Tables']['clubs']['Update'] = {
      name,
      description,
      eligibility_criteria: eligibility,
    };

    const hasNewLogo = Boolean(logoFile && logoFile.size > 0);
    if (logoFile && logoFile.size > 0) {
      const logoUrl = await uploadFile(
        adminClient,
        'club-logos',
        `logos/${Date.now()}_${logoFile.name}`,
        logoFile
      );
      updatePayload.logo_url = logoUrl;
    }

    const { error } = await adminClient.from('clubs').update(updatePayload).eq('id', clubId);

    if (error) throw error;

    await logAdminAction(adminClient, admin.id, 'UPDATE_CLUB', 'clubs', clubId, {
      name,
      description,
      hasNewLogo,
      eligibility,
    });
    await invalidateSharedCache('clubs:list');
    await invalidateSharedCache('events:list:*');

    revalidatePath('/clubs');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to update club.' };
  }
}

export async function deleteClubAction(clubId: string) {
  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    const { error } = await adminClient.from('clubs').delete().eq('id', clubId);

    if (error) throw error;

    await logAdminAction(adminClient, admin.id, 'DELETE_CLUB', 'clubs', clubId, { deleted: true });
    await invalidateSharedCache('clubs:list');
    await invalidateSharedCache('events:list:*');

    revalidatePath('/clubs');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to delete club.' };
  }
}

interface ModerateEventUpdates {
  title: string;
  description: string;
  prizePool?: string | number;
  teamSize?: string | number;
  mode: Database['public']['Tables']['events']['Row']['mode'];
  status: Database['public']['Tables']['events']['Row']['status'];
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  highlightsText?: string | null;
}

// Event Oversight
export async function moderateEventAction(eventId: string, updates: ModerateEventUpdates) {
  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    const { error } = await adminClient
      .from('events')
      .update({
        title: updates.title,
        description: updates.description,
        prize_pool: parseFloat(String(updates.prizePool ?? '0')),
        team_size: parseInt(String(updates.teamSize ?? '1'), 10),
        mode: updates.mode,
        status: updates.status,
        start_date: updates.startDate,
        end_date: updates.endDate,
        registration_deadline: updates.registrationDeadline,
        highlights_text: updates.highlightsText || null,
      })
      .eq('id', eventId);

    if (error) throw error;

    await logAdminAction(
      adminClient,
      admin.id,
      'MODERATE_EVENT',
      'events',
      eventId,
      updates as unknown as Json
    );
    await invalidateSharedCache('events:list:*');

    revalidatePath('/events');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to update event.' };
  }
}

export async function deleteEventAction(eventId: string) {
  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    const { error } = await adminClient.from('events').delete().eq('id', eventId);

    if (error) throw error;

    await logAdminAction(adminClient, admin.id, 'DELETE_EVENT', 'events', eventId, { deleted: true });
    await invalidateSharedCache('events:list:*');

    revalidatePath('/events');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to delete event.' };
  }
}

// Registration oversight
export async function deleteRegistrationAction(regId: string) {
  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    const { error } = await adminClient.from('registrations').delete().eq('id', regId);

    if (error) throw error;

    await logAdminAction(adminClient, admin.id, 'DELETE_REGISTRATION', 'registrations', regId, {
      deleted: true,
    });

    revalidatePath('/registrations');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to delete registration.' };
  }
}

interface TransactionUpdates {
  amount: string | number;
  type: Database['public']['Tables']['transactions']['Row']['type'];
  description: string;
  date: string;
}

// Financial oversight
export async function updateTransactionAction(txId: string, updates: TransactionUpdates) {
  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    const { error } = await adminClient
      .from('transactions')
      .update({
        amount: parseFloat(String(updates.amount)),
        type: updates.type,
        description: updates.description,
        date: updates.date,
      })
      .eq('id', txId);

    if (error) throw error;

    await logAdminAction(
      adminClient,
      admin.id,
      'UPDATE_TRANSACTION',
      'transactions',
      txId,
      updates as unknown as Json
    );

    revalidatePath('/transactions');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to update transaction.' };
  }
}

export async function deleteTransactionAction(txId: string) {
  const ctx = await requireAdmin();
  if (!ctx) return { error: 'Unauthorized' };
  const { admin, adminClient } = ctx;

  try {
    const { error } = await adminClient.from('transactions').delete().eq('id', txId);

    if (error) throw error;

    await logAdminAction(adminClient, admin.id, 'DELETE_TRANSACTION', 'transactions', txId, {
      deleted: true,
    });

    revalidatePath('/transactions');
    revalidatePath('/');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to delete transaction.' };
  }
}
