'use server';

import { createServerSideClient, createServiceClient } from '../../lib/supabase';
import { getRegistrationQueue, isRedisConfigured } from '../../lib/redis';
import { sendUserNotification } from './notifications';
import { revalidatePath } from 'next/cache';

function generateTicketCode(): string {
  const raw = crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase();
  return `CP-${raw}`;
}

export async function registerForEventAction(eventId: string) {
  if (!eventId) {
    return { error: 'Event ID is required' };
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: 'Unauthorized. Please sign in.' };
  }

  const serviceClient = createServiceClient();
  const { data: student } = await serviceClient
    .from('student_profiles')
    .select('user_id, name')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!student) {
    return { error: 'Only student accounts can register for events.' };
  }

  const { data: existingReg } = await serviceClient
    .from('registrations')
    .select('id')
    .eq('event_id', eventId)
    .eq('student_user_id', user.id)
    .maybeSingle();

  if (existingReg) {
    return { error: 'You are already registered for this event.' };
  }

  const { data: event, error: eventError } = await serviceClient
    .from('events')
    .select('id, title, registration_deadline, capacity')
    .eq('id', eventId)
    .single();

  if (eventError || !event) {
    return { error: 'Event not found.' };
  }

  if (new Date() > new Date(event.registration_deadline)) {
    return { error: 'The registration deadline for this event has passed.' };
  }

  if (event.capacity && event.capacity > 0) {
    const { count: currentCount } = await serviceClient
      .from('registrations')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', eventId);
    if ((currentCount || 0) >= event.capacity) {
      return { error: 'This event has reached full capacity.' };
    }
  }

  if (isRedisConfigured()) {
    try {
      const queue = getRegistrationQueue();
      await queue.add('register-student', {
        eventId,
        studentUserId: user.id,
      });

      revalidatePath(`/events/${eventId}`);
      revalidatePath(`/student/event/${eventId}`);
      revalidatePath('/events');
      revalidatePath('/student');

      return {
        success: true,
        message: 'Your registration request is queued. Your entry pass will appear shortly!',
      };
    } catch (error: unknown) {
      console.error('Queue error:', error);
      return { error: 'Failed to queue your registration. Please try again.' };
    }
  }

  const ticketCode = generateTicketCode();
  const { error: insertError } = await serviceClient.from('registrations').insert({
    event_id: eventId,
    student_user_id: user.id,
    ticket_code: ticketCode,
  });

  if (insertError) {
    if (insertError.code === '23505') {
      return { error: 'You are already registered for this event.' };
    }
    console.error('Registration insert error:', insertError);
    return { error: 'Failed to register for this event. Please try again.' };
  }

  await sendUserNotification(user.id, {
    title: 'Registration Confirmed',
    message: `Your RSVP for ${event.title} is confirmed. Pass ID: ${ticketCode}.`,
    type: 'success',
    link: '/student',
  });

  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/student/event/${eventId}`);
  revalidatePath('/events');
  revalidatePath('/student');
  revalidatePath('/coordinator');

  return { success: true, message: 'Successfully registered! Your digital entry pass is ready.' };
}

export async function cancelRegistrationAction(eventId: string) {
  if (!eventId) return { error: 'Event ID is required.' };

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized. Please sign in.' };

  const serviceClient = createServiceClient();
  const { data: reg } = await serviceClient
    .from('registrations')
    .select('id, attended')
    .eq('event_id', eventId)
    .eq('student_user_id', user.id)
    .maybeSingle();

  if (!reg) {
    return { error: 'Registration not found.' };
  }

  if (reg.attended) {
    return { error: 'Cannot cancel registration after attendance has been checked in.' };
  }

  const { error } = await serviceClient
    .from('registrations')
    .delete()
    .eq('id', reg.id)
    .eq('student_user_id', user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/student/event/${eventId}`);
  revalidatePath('/events');
  revalidatePath('/student');
  revalidatePath('/coordinator');

  return { success: true, message: 'Registration cancelled.' };
}
