'use server';

import { revalidatePath } from 'next/cache';
import { createServerSideClient, createServiceClient } from '../../lib/supabase';

export async function sendUserNotification(
  userId: string,
  payload: {
    title: string;
    message: string;
    type?: 'info' | 'success' | 'warning';
    link?: string;
  }
): Promise<void> {
  try {
    const serviceClient = createServiceClient();
    await serviceClient.from('notifications').insert({
      user_id: userId,
      title: payload.title,
      message: payload.message,
      type: payload.type || 'info',
      link: payload.link || null,
    });
  } catch {
    // Non-fatal if notifications table isn't migrated yet
  }
}

export async function markNotificationReadAction(notificationId: string) {
  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const serviceClient = createServiceClient();
    await serviceClient
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', user.id);

    revalidatePath('/student');
    revalidatePath('/coordinator');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to update notification.' };
  }
}

export async function markAllNotificationsReadAction() {
  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const serviceClient = createServiceClient();
    await serviceClient
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);

    revalidatePath('/student');
    revalidatePath('/coordinator');
    return { success: true };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to mark notifications read.' };
  }
}
