'use server';

import type { CoordinatorProfileRow } from '@repo/supabase';
import { createServerSideClient, createServiceClient } from '../../lib/supabase';
import { getRedisClient, invalidateCache, isRedisConfigured } from '../../lib/redis';
import { revalidatePath } from 'next/cache';

type Occupation = CoordinatorProfileRow['occupation'];

async function invalidateEventCaches() {
  if (!isRedisConfigured()) return;
  try {
    const redis = getRedisClient();
    await invalidateCache(redis, 'events:list:*');
    await invalidateCache(redis, 'events:list:all');
  } catch (err) {
    console.warn('Failed to invalidate event caches:', err);
  }
}

// Helper to check if coordinator has management permissions
async function getApprovedCoordinator(
  userId: string,
  allowedOccupations?: Occupation[]
): Promise<CoordinatorProfileRow> {
  const serviceClient = createServiceClient();
  const { data: coord, error } = await serviceClient
    .from('coordinator_profiles')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !coord || coord.status !== 'approved') {
    throw new Error('Unauthorized or account not approved');
  }

  if (allowedOccupations && !allowedOccupations.includes(coord.occupation)) {
    throw new Error('Unauthorized: Insufficient privileges for this role');
  }

  return coord;
}

export async function createEventAction(formData: FormData) {
  const title = (formData.get('title') as string)?.trim();
  let description = (formData.get('description') as string)?.trim();
  const registrationFee = (formData.get('registrationFee') as string)?.trim();
  const prizePoolRaw = (formData.get('prizePool') as string) || '0';
  const teamSizeRaw = (formData.get('teamSize') as string) || '1';
  const mode = formData.get('mode') as 'online' | 'offline';
  const startDate = formData.get('startDate') as string;
  const endDate = formData.get('endDate') as string;
  const regDeadline = formData.get('registrationDeadline') as string;
  const photoUrl = (formData.get('photoUrl') as string)?.trim();

  if (!title || !description || !startDate || !endDate || !regDeadline) {
    return { error: 'Title, description, and all event dates are required.' };
  }

  if (mode !== 'online' && mode !== 'offline') {
    return { error: 'Invalid event mode.' };
  }

  if (isNaN(Date.parse(startDate)) || isNaN(Date.parse(endDate)) || isNaN(Date.parse(regDeadline))) {
    return { error: 'Invalid date format.' };
  }

  const prizePool = parseFloat(prizePoolRaw);
  const teamSize = parseInt(teamSizeRaw, 10);
  if (isNaN(prizePool) || prizePool < 0 || isNaN(teamSize) || teamSize < 1) {
    return { error: 'Prize pool must be non-negative and team size must be at least 1.' };
  }

  if (registrationFee) {
    description += `\n\nRegistration Fee: $${registrationFee}`;
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const coord = await getApprovedCoordinator(user.id, ['president', 'vice_president']);
    const serviceClient = createServiceClient();

    const { data: event, error: eventError } = await serviceClient
      .from('events')
      .insert({
        club_id: coord.club_id,
        title,
        description,
        prize_pool: prizePool,
        team_size: teamSize,
        mode,
        status: 'upcoming',
        start_date: startDate,
        end_date: endDate,
        registration_deadline: regDeadline,
        photo_urls: photoUrl ? [photoUrl] : [],
        created_by: coord.user_id,
      })
      .select()
      .single();

    if (eventError) throw eventError;

    await invalidateEventCaches();
    revalidatePath('/student');
    revalidatePath('/coordinator');

    return { success: true, event };
  } catch (error: unknown) {
    console.error('Create event error:', error);
    const message = error instanceof Error ? error.message : 'Failed to create event.';
    return { error: message };
  }
}

export async function updateEventAction(eventId: string, formData: FormData) {
  const title = (formData.get('title') as string)?.trim();
  const description = (formData.get('description') as string)?.trim();
  const prizePoolRaw = (formData.get('prizePool') as string) || '0';
  const teamSizeRaw = (formData.get('teamSize') as string) || '1';
  const mode = formData.get('mode') as 'online' | 'offline';
  const status = formData.get('status') as 'upcoming' | 'ongoing' | 'past';
  const startDate = formData.get('startDate') as string;
  const endDate = formData.get('endDate') as string;
  const regDeadline = formData.get('registrationDeadline') as string;
  const highlightsText = (formData.get('highlightsText') as string)?.trim();
  const photoUrl = (formData.get('photoUrl') as string)?.trim();

  if (!eventId || !title || !description || !startDate || !endDate || !regDeadline) {
    return { error: 'Title, description, and all event dates are required.' };
  }

  if (mode !== 'online' && mode !== 'offline') {
    return { error: 'Invalid event mode.' };
  }

  if (status !== 'upcoming' && status !== 'ongoing' && status !== 'past') {
    return { error: 'Invalid event status.' };
  }

  if (isNaN(Date.parse(startDate)) || isNaN(Date.parse(endDate)) || isNaN(Date.parse(regDeadline))) {
    return { error: 'Invalid date format.' };
  }

  const prizePool = parseFloat(prizePoolRaw);
  const teamSize = parseInt(teamSizeRaw, 10);
  if (isNaN(prizePool) || prizePool < 0 || isNaN(teamSize) || teamSize < 1) {
    return { error: 'Prize pool must be non-negative and team size must be at least 1.' };
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const coord = await getApprovedCoordinator(user.id, ['president', 'vice_president']);
    const serviceClient = createServiceClient();

    const { error: eventError } = await serviceClient
      .from('events')
      .update({
        title,
        description,
        prize_pool: prizePool,
        team_size: teamSize,
        mode,
        status,
        start_date: startDate,
        end_date: endDate,
        registration_deadline: regDeadline,
        highlights_text: highlightsText || null,
        photo_urls: photoUrl ? [photoUrl] : [],
      })
      .eq('id', eventId)
      .eq('club_id', coord.club_id);

    if (eventError) throw eventError;

    await invalidateEventCaches();
    revalidatePath('/student');
    revalidatePath(`/student/event/${eventId}`);
    revalidatePath('/coordinator');

    return { success: true };
  } catch (error: unknown) {
    console.error('Update event error:', error);
    const message = error instanceof Error ? error.message : 'Failed to update event.';
    return { error: message };
  }
}

export async function deleteEventAction(eventId: string) {
  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const coord = await getApprovedCoordinator(user.id, ['president', 'vice_president']);
    const serviceClient = createServiceClient();

    const { error: eventError } = await serviceClient
      .from('events')
      .delete()
      .eq('id', eventId)
      .eq('club_id', coord.club_id);

    if (eventError) throw eventError;

    await invalidateEventCaches();
    revalidatePath('/student');
    revalidatePath('/coordinator');

    return { success: true };
  } catch (error: unknown) {
    console.error('Delete event error:', error);
    const message = error instanceof Error ? error.message : 'Failed to delete event.';
    return { error: message };
  }
}

export async function createTransactionAction(formData: FormData) {
  const type = formData.get('type') as 'income' | 'expense';
  const amount = parseFloat(formData.get('amount') as string);
  const description = (formData.get('description') as string)?.trim();
  const date = formData.get('date') as string;

  if ((type !== 'income' && type !== 'expense') || isNaN(amount) || amount <= 0 || !description) {
    return { error: 'Invalid transaction inputs.' };
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const coord = await getApprovedCoordinator(user.id, ['treasurer']);
    const serviceClient = createServiceClient();

    const { error: txError } = await serviceClient.from('transactions').insert({
      club_id: coord.club_id,
      type,
      amount,
      description,
      date: date || new Date().toISOString(),
      created_by: coord.user_id,
    });

    if (txError) throw txError;

    revalidatePath('/coordinator/transactions');
    return { success: true };
  } catch (error: unknown) {
    console.error('Create transaction error:', error);
    const message = error instanceof Error ? error.message : 'Failed to record transaction.';
    return { error: message };
  }
}
