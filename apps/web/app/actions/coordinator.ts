'use server';

import type { CoordinatorProfileRow } from '@repo/supabase';
import { createServerSideClient, createServiceClient } from '../../lib/supabase';
import { getRedisClient, invalidateCache, isRedisConfigured } from '../../lib/redis';
import { DOCUMENT_MIME_TYPES, IMAGE_MIME_TYPES, uploadPublicFile } from '../../lib/storage';
import { sendUserNotification } from './notifications';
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
  const description = (formData.get('description') as string)?.trim();
  const registrationFeeRaw = (formData.get('registrationFee') as string) || '0';
  const prizePoolRaw = (formData.get('prizePool') as string) || '0';
  const teamSizeRaw = (formData.get('teamSize') as string) || '1';
  const capacityRaw = (formData.get('capacity') as string)?.trim();
  const venue = (formData.get('venue') as string)?.trim() || null;
  const agenda = (formData.get('agenda') as string)?.trim() || null;
  const mode = formData.get('mode') as 'online' | 'offline';
  const startDate = formData.get('startDate') as string;
  const endDate = formData.get('endDate') as string;
  const regDeadline = formData.get('registrationDeadline') as string;
  const photoUrlInput = (formData.get('photoUrl') as string)?.trim();
  const bannerFile = formData.get('bannerFile') as File | null;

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
  const registrationFee = parseFloat(registrationFeeRaw);
  const teamSize = parseInt(teamSizeRaw, 10);
  const capacity = capacityRaw ? parseInt(capacityRaw, 10) : null;

  if (
    isNaN(prizePool) ||
    prizePool < 0 ||
    isNaN(registrationFee) ||
    registrationFee < 0 ||
    isNaN(teamSize) ||
    teamSize < 1 ||
    (capacity !== null && (isNaN(capacity) || capacity < 1))
  ) {
    return { error: 'Check numeric inputs: amounts must be >= 0 and team size / capacity >= 1.' };
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const coord = await getApprovedCoordinator(user.id, ['president', 'vice_president']);
    const serviceClient = createServiceClient();

    let finalBannerUrl = photoUrlInput || '';
    if (bannerFile && bannerFile.size > 0) {
      finalBannerUrl = await uploadPublicFile(
        serviceClient,
        'event-banners',
        `banners/${coord.club_id}_${Date.now()}_${bannerFile.name}`,
        bannerFile,
        IMAGE_MIME_TYPES
      );
    }

    const { data: event, error: eventError } = await serviceClient
      .from('events')
      .insert({
        club_id: coord.club_id,
        title,
        description,
        prize_pool: prizePool,
        registration_fee: registrationFee,
        team_size: teamSize,
        capacity,
        venue,
        agenda,
        mode,
        status: 'upcoming',
        start_date: startDate,
        end_date: endDate,
        registration_deadline: regDeadline,
        photo_urls: finalBannerUrl ? [finalBannerUrl] : [],
        created_by: coord.user_id,
      })
      .select()
      .single();

    if (eventError) throw eventError;

    await invalidateEventCaches();
    revalidatePath('/');
    revalidatePath('/events');
    revalidatePath('/student');
    revalidatePath('/coordinator');

    return { success: true, event };
  } catch (error: unknown) {
    console.error('Create event error:', error);
    return { error: error instanceof Error ? error.message : 'Failed to create event.' };
  }
}

export async function updateEventAction(eventId: string, formData: FormData) {
  const title = (formData.get('title') as string)?.trim();
  const description = (formData.get('description') as string)?.trim();
  const prizePoolRaw = (formData.get('prizePool') as string) || '0';
  const registrationFeeRaw = (formData.get('registrationFee') as string) || '0';
  const teamSizeRaw = (formData.get('teamSize') as string) || '1';
  const capacityRaw = (formData.get('capacity') as string)?.trim();
  const venue = (formData.get('venue') as string)?.trim() || null;
  const agenda = (formData.get('agenda') as string)?.trim() || null;
  const mode = formData.get('mode') as 'online' | 'offline';
  const status = formData.get('status') as 'upcoming' | 'ongoing' | 'past';
  const startDate = formData.get('startDate') as string;
  const endDate = formData.get('endDate') as string;
  const regDeadline = formData.get('registrationDeadline') as string;
  const highlightsText = (formData.get('highlightsText') as string)?.trim();
  const photoUrlInput = (formData.get('photoUrl') as string)?.trim();
  const bannerFile = formData.get('bannerFile') as File | null;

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
  const registrationFee = parseFloat(registrationFeeRaw);
  const teamSize = parseInt(teamSizeRaw, 10);
  const capacity = capacityRaw ? parseInt(capacityRaw, 10) : null;

  if (
    isNaN(prizePool) ||
    prizePool < 0 ||
    isNaN(registrationFee) ||
    registrationFee < 0 ||
    isNaN(teamSize) ||
    teamSize < 1 ||
    (capacity !== null && (isNaN(capacity) || capacity < 1))
  ) {
    return { error: 'Check numeric inputs: amounts must be >= 0 and team size / capacity >= 1.' };
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const coord = await getApprovedCoordinator(user.id, ['president', 'vice_president']);
    const serviceClient = createServiceClient();

    let finalBannerUrl = photoUrlInput || '';
    if (bannerFile && bannerFile.size > 0) {
      finalBannerUrl = await uploadPublicFile(
        serviceClient,
        'event-banners',
        `banners/${coord.club_id}_${Date.now()}_${bannerFile.name}`,
        bannerFile,
        IMAGE_MIME_TYPES
      );
    }

    const { error: eventError } = await serviceClient
      .from('events')
      .update({
        title,
        description,
        prize_pool: prizePool,
        registration_fee: registrationFee,
        team_size: teamSize,
        capacity,
        venue,
        agenda,
        mode,
        status,
        start_date: startDate,
        end_date: endDate,
        registration_deadline: regDeadline,
        highlights_text: highlightsText || null,
        photo_urls: finalBannerUrl ? [finalBannerUrl] : [],
      })
      .eq('id', eventId)
      .eq('club_id', coord.club_id);

    if (eventError) throw eventError;

    await invalidateEventCaches();
    revalidatePath('/');
    revalidatePath('/events');
    revalidatePath(`/events/${eventId}`);
    revalidatePath('/student');
    revalidatePath(`/student/event/${eventId}`);
    revalidatePath('/coordinator');

    return { success: true };
  } catch (error: unknown) {
    console.error('Update event error:', error);
    return { error: error instanceof Error ? error.message : 'Failed to update event.' };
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
    revalidatePath('/');
    revalidatePath('/events');
    revalidatePath('/student');
    revalidatePath('/coordinator');

    return { success: true };
  } catch (error: unknown) {
    console.error('Delete event error:', error);
    return { error: error instanceof Error ? error.message : 'Failed to delete event.' };
  }
}

export async function toggleAttendanceAction(registrationId: string, attended: boolean) {
  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const coord = await getApprovedCoordinator(user.id);
    const serviceClient = createServiceClient();

    const { data: reg } = await serviceClient
      .from('registrations')
      .select('id, student_user_id, event_id, events(club_id, title)')
      .eq('id', registrationId)
      .maybeSingle();

    const eventInfo = reg?.events as unknown as { club_id: string; title: string } | null;
    if (!reg || !eventInfo || eventInfo.club_id !== coord.club_id) {
      return { error: 'Registration not found for your club.' };
    }

    const { error } = await serviceClient
      .from('registrations')
      .update({
        attended,
        checked_in_at: attended ? new Date().toISOString() : null,
        checked_in_by: attended ? user.id : null,
      })
      .eq('id', registrationId);

    if (error) throw error;

    if (attended) {
      await sendUserNotification(reg.student_user_id, {
        title: 'Event Attendance Verified',
        message: `You have been checked in for ${eventInfo.title}. Your participation certificate is now ready!`,
        type: 'success',
        link: '/student?tab=certificates',
      });
    }

    revalidatePath('/coordinator');
    revalidatePath('/student');
    return { success: true };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Failed to update attendance.' };
  }
}

export async function checkInByTicketCodeAction(rawInput: string) {
  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  // Support either raw ticket code (CP-XXXXX) or JSON QR payload {"ticketCode":"CP-XXXXX"}
  let ticketCode = rawInput.trim();
  if (ticketCode.startsWith('{')) {
    try {
      const parsed = JSON.parse(ticketCode) as { ticketCode?: string };
      if (parsed.ticketCode) ticketCode = parsed.ticketCode.trim();
    } catch {
      // Keep raw input
    }
  }
  ticketCode = ticketCode.toUpperCase();

  if (!ticketCode) {
    return { error: 'Please scan or enter a valid ticket code.' };
  }

  try {
    const coord = await getApprovedCoordinator(user.id);
    const serviceClient = createServiceClient();

    const { data: reg } = await serviceClient
      .from('registrations')
      .select('id, attended, ticket_code, student_user_id, events(club_id, title), student_profiles(name, usn)')
      .eq('ticket_code', ticketCode)
      .maybeSingle();

    const eventInfo = reg?.events as unknown as { club_id: string; title: string } | null;
    const studentInfo = reg?.student_profiles as unknown as { name: string; usn: string | null } | null;

    if (!reg || !eventInfo) {
      return { error: `No registration found for ticket code "${ticketCode}".` };
    }

    if (eventInfo.club_id !== coord.club_id) {
      return { error: 'This ticket belongs to a different club event.' };
    }

    if (reg.attended) {
      return {
        success: true,
        alreadyCheckedIn: true,
        studentName: studentInfo?.name || 'Student',
        usn: studentInfo?.usn || null,
        eventTitle: eventInfo.title,
        ticketCode,
      };
    }

    const { error } = await serviceClient
      .from('registrations')
      .update({
        attended: true,
        checked_in_at: new Date().toISOString(),
        checked_in_by: user.id,
      })
      .eq('id', reg.id);

    if (error) throw error;

    await sendUserNotification(reg.student_user_id, {
      title: 'Event Check-in Successful',
      message: `Checked in for ${eventInfo.title}. Your participation certificate is available in your dashboard.`,
      type: 'success',
      link: '/student?tab=certificates',
    });

    revalidatePath('/coordinator');
    revalidatePath('/student');

    return {
      success: true,
      alreadyCheckedIn: false,
      studentName: studentInfo?.name || 'Student',
      usn: studentInfo?.usn || null,
      eventTitle: eventInfo.title,
      ticketCode,
    };
  } catch (error: unknown) {
    return { error: error instanceof Error ? error.message : 'Check-in failed.' };
  }
}

export async function createTransactionAction(formData: FormData) {
  const type = formData.get('type') as 'income' | 'expense';
  const amount = parseFloat(formData.get('amount') as string);
  const description = (formData.get('description') as string)?.trim();
  const category = (formData.get('category') as string)?.trim() || 'General';
  const notes = (formData.get('notes') as string)?.trim() || null;
  const receiptUrlInput = (formData.get('receiptUrl') as string)?.trim() || null;
  const receiptFile = formData.get('receiptFile') as File | null;
  const date = formData.get('date') as string;

  if ((type !== 'income' && type !== 'expense') || isNaN(amount) || amount <= 0 || !description) {
    return { error: 'Valid transaction type, positive amount, and description are required.' };
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized' };

  try {
    const coord = await getApprovedCoordinator(user.id, ['treasurer']);
    const serviceClient = createServiceClient();

    let finalReceiptUrl = receiptUrlInput;
    if (receiptFile && receiptFile.size > 0) {
      finalReceiptUrl = await uploadPublicFile(
        serviceClient,
        'receipts',
        `club_${coord.club_id}/${Date.now()}_${receiptFile.name}`,
        receiptFile,
        DOCUMENT_MIME_TYPES
      );
    }

    const { error: txError } = await serviceClient.from('transactions').insert({
      club_id: coord.club_id,
      type,
      amount,
      category,
      description,
      notes,
      receipt_url: finalReceiptUrl,
      date: date || new Date().toISOString(),
      created_by: coord.user_id,
    });

    if (txError) throw txError;

    revalidatePath('/coordinator/transactions');
    revalidatePath('/coordinator');
    return { success: true };
  } catch (error: unknown) {
    console.error('Create transaction error:', error);
    return { error: error instanceof Error ? error.message : 'Failed to record transaction.' };
  }
}
