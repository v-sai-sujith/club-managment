'use server';

import { createServerSideClient, createServiceClient } from '../../lib/supabase';
import { IMAGE_MIME_TYPES, uploadPublicFile } from '../../lib/storage';
import { revalidatePath } from 'next/cache';

export async function updateStudentProfileAction(formData: FormData) {
  const name = (formData.get('name') as string)?.trim();
  const college = (formData.get('college') as string)?.trim();
  const year = parseInt(formData.get('year') as string, 10);
  const phone = (formData.get('phone') as string)?.trim();
  const usn = (formData.get('usn') as string)?.trim() || null;
  const branch = (formData.get('branch') as string)?.trim() || null;
  const semesterRaw = (formData.get('semester') as string)?.trim();
  const semester = semesterRaw ? parseInt(semesterRaw, 10) : null;
  const avatarUrlInput = (formData.get('avatarUrl') as string)?.trim() || null;
  const avatarFile = formData.get('avatarFile') as File | null;

  if (!name || !college || isNaN(year) || year < 1 || year > 10 || !phone) {
    return { error: 'Name, college, phone, and a valid academic year are required.' };
  }

  if (semester !== null && (isNaN(semester) || semester < 1 || semester > 12)) {
    return { error: 'Semester must be between 1 and 12.' };
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const serviceClient = createServiceClient();

    let finalAvatarUrl = avatarUrlInput;
    if (avatarFile && avatarFile.size > 0) {
      finalAvatarUrl = await uploadPublicFile(
        serviceClient,
        'avatars',
        `students/${user.id}_${Date.now()}_${avatarFile.name}`,
        avatarFile,
        IMAGE_MIME_TYPES
      );
    }

    const { error } = await serviceClient
      .from('student_profiles')
      .update({
        name,
        college,
        year,
        phone,
        usn,
        branch,
        semester,
        avatar_url: finalAvatarUrl,
      })
      .eq('user_id', user.id);

    if (error) throw error;

    revalidatePath('/student');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (err: unknown) {
    console.error('Update student profile error:', err);
    return { error: err instanceof Error ? err.message : 'Failed to update profile.' };
  }
}

export async function updateCoordinatorProfileAction(formData: FormData) {
  const name = (formData.get('name') as string)?.trim();
  const college = (formData.get('college') as string)?.trim();
  const phone = (formData.get('phone') as string)?.trim();
  const photoUrlInput = (formData.get('photoUrl') as string)?.trim();
  const photoFile = formData.get('photoFile') as File | null;

  if (!name || !college || !phone) {
    return { error: 'Name, college, and phone are required.' };
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const serviceClient = createServiceClient();
    let finalPhotoUrl = photoUrlInput || '';

    if (photoFile && photoFile.size > 0) {
      finalPhotoUrl = await uploadPublicFile(
        serviceClient,
        'coordinator-uploads',
        `photos/${user.id}_${Date.now()}_${photoFile.name}`,
        photoFile,
        IMAGE_MIME_TYPES
      );
    }

    if (!finalPhotoUrl) {
      return { error: 'A profile photo URL or uploaded image is required.' };
    }

    const { error } = await serviceClient
      .from('coordinator_profiles')
      .update({ name, college, phone, photo_url: finalPhotoUrl })
      .eq('user_id', user.id);

    if (error) throw error;

    revalidatePath('/coordinator');
    return { success: true };
  } catch (err: unknown) {
    console.error('Update coordinator profile error:', err);
    return { error: err instanceof Error ? err.message : 'Failed to update profile.' };
  }
}
