'use server';

import { getRedisConnection, invalidateCache } from '@repo/redis';
import { slugifyClubName, type Json } from '@repo/supabase';
import { revalidatePath } from 'next/cache';
import { createAdminServiceClient, createServerSideClient } from '../../lib/supabase';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

async function requireAdmin() {
  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error('Unauthorized: Admin session required.');

  const serviceClient = createAdminServiceClient();
  const { data: profile } = await serviceClient
    .from('profiles')
    .select('role, email')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'admin') {
    throw new Error('Forbidden: Admin privileges required.');
  }

  return { adminId: user.id, adminEmail: profile.email || user.email || '', serviceClient };
}

async function invalidateCaches() {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return;
  try {
    const redis = getRedisConnection(redisUrl);
    await invalidateCache(redis, 'clubs:list*');
    await invalidateCache(redis, 'events:list*');
  } catch (err) {
    console.warn('Cache invalidation skipped:', err);
  }
}

async function writeAuditLog(
  serviceClient: ReturnType<typeof createAdminServiceClient>,
  adminId: string,
  action: string,
  targetTable: string,
  targetId: string,
  details: Record<string, unknown>
) {
  try {
    await serviceClient.from('admin_audit_log').insert({
      admin_id: adminId,
      action,
      target_table: targetTable,
      target_id: targetId,
      details: details as unknown as Json,
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

async function uploadClubLogo(
  serviceClient: ReturnType<typeof createAdminServiceClient>,
  clubSlug: string,
  file: File
): Promise<string> {
  if (file.size > MAX_FILE_SIZE) throw new Error('Logo image must be smaller than 5MB.');
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Logo must be JPEG, PNG, or WEBP.');
  }

  const { data: buckets } = await serviceClient.storage.listBuckets();
  if (!buckets?.some((b) => b.name === 'club-logos')) {
    await serviceClient.storage.createBucket('club-logos', { public: true });
  }

  const ext = file.name.split('.').pop() || 'png';
  const filePath = `logos/${clubSlug}_${Date.now()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await serviceClient.storage
    .from('club-logos')
    .upload(filePath, buffer, { contentType: file.type, upsert: true });

  if (error) throw error;
  const {
    data: { publicUrl },
  } = serviceClient.storage.from('club-logos').getPublicUrl(filePath);
  return publicUrl;
}

export async function createClubGovAction(formData: FormData) {
  const name = (formData.get('name') as string)?.trim();
  const description = (formData.get('description') as string)?.trim();
  const eligibilityCriteria = (formData.get('eligibilityCriteria') as string)?.trim() || 'Open to all enrolled students.';
  const category = (formData.get('category') as string)?.trim() || 'General';
  const slugInput = (formData.get('slug') as string)?.trim();
  const logoUrlInput = (formData.get('logoUrl') as string)?.trim();
  const logoFile = formData.get('logoFile') as File | null;

  if (!name || !description) {
    return { error: 'Club name and description are required.' };
  }

  const slug = slugifyClubName(slugInput || name);

  try {
    const { adminId, serviceClient } = await requireAdmin();

    let finalLogoUrl =
      logoUrlInput ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0369a1&color=fff&size=256`;

    if (logoFile && logoFile.size > 0) {
      finalLogoUrl = await uploadClubLogo(serviceClient, slug, logoFile);
    }

    const { data: club, error } = await serviceClient
      .from('clubs')
      .insert({
        name,
        slug,
        category,
        description,
        eligibility_criteria: eligibilityCriteria,
        logo_url: finalLogoUrl,
        is_archived: false,
      })
      .select()
      .single();

    if (error) throw error;

    await writeAuditLog(serviceClient, adminId, 'create_club', 'clubs', club.id, {
      name,
      category,
      slug,
    });
    await invalidateCaches();
    revalidatePath('/clubs');
    revalidatePath('/');
    return { success: true, club };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to create club.' };
  }
}

export async function updateClubGovAction(clubId: string, formData: FormData) {
  const name = (formData.get('name') as string)?.trim();
  const description = (formData.get('description') as string)?.trim();
  const eligibilityCriteria = (formData.get('eligibilityCriteria') as string)?.trim();
  const category = (formData.get('category') as string)?.trim() || 'General';
  const slugInput = (formData.get('slug') as string)?.trim();
  const logoUrlInput = (formData.get('logoUrl') as string)?.trim();
  const logoFile = formData.get('logoFile') as File | null;

  if (!clubId || !name || !description || !eligibilityCriteria) {
    return { error: 'Club ID, name, description, and eligibility criteria are required.' };
  }

  const slug = slugifyClubName(slugInput || name);

  try {
    const { adminId, serviceClient } = await requireAdmin();

    let finalLogoUrl = logoUrlInput;
    if (logoFile && logoFile.size > 0) {
      finalLogoUrl = await uploadClubLogo(serviceClient, slug, logoFile);
    }

    const { error } = await serviceClient
      .from('clubs')
      .update({
        name,
        slug,
        category,
        description,
        eligibility_criteria: eligibilityCriteria,
        ...(finalLogoUrl ? { logo_url: finalLogoUrl } : {}),
      })
      .eq('id', clubId);

    if (error) throw error;

    await writeAuditLog(serviceClient, adminId, 'update_club', 'clubs', clubId, {
      name,
      category,
      slug,
    });
    await invalidateCaches();
    revalidatePath('/clubs');
    revalidatePath('/');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to update club.' };
  }
}

export async function archiveClubAction(clubId: string, isArchived: boolean) {
  if (!clubId) return { error: 'Club ID is required.' };

  try {
    const { adminId, serviceClient } = await requireAdmin();

    const { error } = await serviceClient
      .from('clubs')
      .update({ is_archived: isArchived })
      .eq('id', clubId);

    if (error) throw error;

    await writeAuditLog(
      serviceClient,
      adminId,
      isArchived ? 'archive_club' : 'restore_club',
      'clubs',
      clubId,
      { is_archived: isArchived }
    );
    await invalidateCaches();
    revalidatePath('/clubs');
    revalidatePath('/');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to update archive status.' };
  }
}

export async function reviewCoordinatorWithNotesAction(
  coordinatorUserId: string,
  decision: 'approved' | 'rejected',
  reviewNotes?: string
) {
  if (!coordinatorUserId) return { error: 'Coordinator user ID is required.' };

  try {
    const { adminId, serviceClient } = await requireAdmin();

    const cleanNotes = reviewNotes?.trim() || null;

    const { data: coord } = await serviceClient
      .from('coordinator_profiles')
      .select('name, club_id, occupation, clubs(name)')
      .eq('user_id', coordinatorUserId)
      .maybeSingle();

    const { error } = await serviceClient
      .from('coordinator_profiles')
      .update({
        status: decision,
        review_notes: cleanNotes,
        reviewed_at: new Date().toISOString(),
      })
      .eq('user_id', coordinatorUserId);

    if (error) throw error;

    const clubName = (coord?.clubs as unknown as { name: string } | null)?.name || 'your selected club';

    // Best-effort notification to the coordinator applicant
    try {
      await serviceClient.from('notifications').insert({
        user_id: coordinatorUserId,
        title:
          decision === 'approved'
            ? 'Coordinator Application Approved'
            : 'Coordinator Application Update',
        message:
          decision === 'approved'
            ? `Congratulations! You have been approved as coordinator for ${clubName}.${cleanNotes ? ` Note: ${cleanNotes}` : ''}`
            : `Your coordinator application for ${clubName} was declined.${cleanNotes ? ` Reason: ${cleanNotes}` : ''}`,
        type: decision === 'approved' ? 'success' : 'warning',
        link: '/coordinator',
      });
    } catch {
      // Ignore if notifications table not yet created
    }

    await writeAuditLog(
      serviceClient,
      adminId,
      decision === 'approved' ? 'approve_coordinator' : 'reject_coordinator',
      'coordinator_profiles',
      coordinatorUserId,
      {
        name: coord?.name || null,
        club_id: coord?.club_id || null,
        occupation: coord?.occupation || null,
        review_notes: cleanNotes,
      }
    );

    revalidatePath('/coordinators');
    revalidatePath('/users/coordinators');
    revalidatePath('/');
    revalidatePath('/audit-logs');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to review coordinator.' };
  }
}

export async function updateStudentTagsAction(studentUserId: string, tags: string[]) {
  if (!studentUserId) return { error: 'Student user ID is required.' };

  const cleanTags = Array.from(
    new Set(tags.map((t) => t.trim()).filter(Boolean))
  ).slice(0, 12);

  try {
    const { adminId, serviceClient } = await requireAdmin();

    const { error } = await serviceClient
      .from('student_profiles')
      .update({ tags: cleanTags })
      .eq('user_id', studentUserId);

    if (error) throw error;

    await writeAuditLog(
      serviceClient,
      adminId,
      'update_student_tags',
      'student_profiles',
      studentUserId,
      { tags: cleanTags }
    );

    revalidatePath('/users');
    revalidatePath('/users/all');
    revalidatePath('/users/tags');
    revalidatePath('/audit-logs');
    return { success: true, tags: cleanTags };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to update student tags.' };
  }
}

export async function updateUserRoleAction(
  userId: string,
  role: 'student' | 'coordinator' | 'admin'
) {
  if (!userId || !['student', 'coordinator', 'admin'].includes(role)) {
    return { error: 'Valid user ID and role are required.' };
  }

  try {
    const { adminId, serviceClient } = await requireAdmin();

    if (userId === adminId && role !== 'admin') {
      return { error: 'You cannot demote your own active admin account.' };
    }

    const { error } = await serviceClient
      .from('profiles')
      .update({ role })
      .eq('id', userId);

    if (error) throw error;

    await writeAuditLog(serviceClient, adminId, 'update_user_role', 'profiles', userId, {
      new_role: role,
    });

    revalidatePath('/users');
    revalidatePath('/users/all');
    revalidatePath('/users/coordinators');
    revalidatePath('/audit-logs');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to update account role.' };
  }
}

export async function moderateEventGovAction(
  eventId: string,
  status: 'upcoming' | 'ongoing' | 'past'
) {
  if (!eventId || !['upcoming', 'ongoing', 'past'].includes(status)) {
    return { error: 'Valid event ID and status are required.' };
  }

  try {
    const { adminId, serviceClient } = await requireAdmin();
    const { error } = await serviceClient.from('events').update({ status }).eq('id', eventId);
    if (error) throw error;

    await writeAuditLog(serviceClient, adminId, 'moderate_event_status', 'events', eventId, {
      status,
    });
    await invalidateCaches();
    revalidatePath('/events');
    revalidatePath('/');
    revalidatePath('/audit-logs');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to update event status.' };
  }
}

export async function deleteEventGovAction(eventId: string) {
  if (!eventId) return { error: 'Event ID is required.' };

  try {
    const { adminId, serviceClient } = await requireAdmin();
    const { error } = await serviceClient.from('events').delete().eq('id', eventId);
    if (error) throw error;

    await writeAuditLog(serviceClient, adminId, 'delete_event', 'events', eventId, {});
    await invalidateCaches();
    revalidatePath('/events');
    revalidatePath('/registrations');
    revalidatePath('/');
    revalidatePath('/audit-logs');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to delete event.' };
  }
}

export async function deleteRegistrationGovAction(registrationId: string) {
  if (!registrationId) return { error: 'Registration ID is required.' };

  try {
    const { adminId, serviceClient } = await requireAdmin();
    const { error } = await serviceClient
      .from('registrations')
      .delete()
      .eq('id', registrationId);
    if (error) throw error;

    await writeAuditLog(
      serviceClient,
      adminId,
      'delete_registration',
      'registrations',
      registrationId,
      {}
    );
    revalidatePath('/registrations');
    revalidatePath('/');
    revalidatePath('/audit-logs');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to delete registration.' };
  }
}

export async function deleteTransactionGovAction(transactionId: string) {
  if (!transactionId) return { error: 'Transaction ID is required.' };

  try {
    const { adminId, serviceClient } = await requireAdmin();
    const { error } = await serviceClient
      .from('transactions')
      .delete()
      .eq('id', transactionId);
    if (error) throw error;

    await writeAuditLog(
      serviceClient,
      adminId,
      'delete_transaction',
      'transactions',
      transactionId,
      {}
    );
    revalidatePath('/transactions');
    revalidatePath('/');
    revalidatePath('/audit-logs');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to delete transaction.' };
  }
}

export async function deleteUserGovAction(userId: string) {
  if (!userId) return { error: 'User ID is required.' };

  try {
    const { adminId, serviceClient } = await requireAdmin();
    if (userId === adminId) {
      return { error: 'You cannot delete your own active admin account.' };
    }

    const { error } = await serviceClient.auth.admin.deleteUser(userId);
    if (error) throw error;

    await writeAuditLog(serviceClient, adminId, 'delete_user', 'profiles', userId, {});
    revalidatePath('/users');
    revalidatePath('/users/all');
    revalidatePath('/users/coordinators');
    revalidatePath('/users/tags');
    revalidatePath('/audit-logs');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to delete user.' };
  }
}

export async function deleteClubGovAction(clubId: string) {
  if (!clubId) return { error: 'Club ID is required.' };
  try {
    const { adminId, serviceClient } = await requireAdmin();
    const { error } = await serviceClient.from('clubs').delete().eq('id', clubId);
    if (error) throw error;

    await writeAuditLog(serviceClient, adminId, 'delete_club', 'clubs', clubId, {});
    await invalidateCaches();
    revalidatePath('/clubs');
    revalidatePath('/');
    revalidatePath('/audit-logs');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to delete club.' };
  }
}

export async function adminUpdateEventStatusAction(
  eventId: string,
  status: 'upcoming' | 'ongoing' | 'past'
) {
  if (!eventId || !['upcoming', 'ongoing', 'past'].includes(status)) {
    return { error: 'Invalid event status.' };
  }
  try {
    const { adminId, serviceClient } = await requireAdmin();
    const { error } = await serviceClient.from('events').update({ status }).eq('id', eventId);
    if (error) throw error;

    await writeAuditLog(serviceClient, adminId, 'moderate_event_status', 'events', eventId, { status });
    await invalidateCaches();
    revalidatePath('/events');
    revalidatePath('/');
    revalidatePath('/audit-logs');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to update event status.' };
  }
}

export async function adminDeleteEventAction(eventId: string) {
  if (!eventId) return { error: 'Event ID is required.' };
  try {
    const { adminId, serviceClient } = await requireAdmin();
    const { error } = await serviceClient.from('events').delete().eq('id', eventId);
    if (error) throw error;

    await writeAuditLog(serviceClient, adminId, 'delete_event', 'events', eventId, {});
    await invalidateCaches();
    revalidatePath('/events');
    revalidatePath('/');
    revalidatePath('/audit-logs');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to delete event.' };
  }
}

export async function adminDeleteRegistrationAction(registrationId: string) {
  if (!registrationId) return { error: 'Registration ID is required.' };
  try {
    const { adminId, serviceClient } = await requireAdmin();
    const { error } = await serviceClient.from('registrations').delete().eq('id', registrationId);
    if (error) throw error;

    await writeAuditLog(serviceClient, adminId, 'delete_registration', 'registrations', registrationId, {});
    revalidatePath('/registrations');
    revalidatePath('/');
    revalidatePath('/audit-logs');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to delete registration.' };
  }
}
