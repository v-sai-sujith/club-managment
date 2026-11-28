'use server';

import { createServerSideClient, createServiceClient } from '../../lib/supabase';
import { getRegistrationQueue, isRedisConfigured } from '../../lib/redis';
import { revalidatePath } from 'next/cache';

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
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!student) {
    return { error: 'Only student accounts can register for events.' };
  }

  // Check if already registered
  const { data: existingReg } = await serviceClient
    .from('registrations')
    .select('id')
    .eq('event_id', eventId)
    .eq('student_user_id', user.id)
    .maybeSingle();

  if (existingReg) {
    return { error: 'You are already registered for this event.' };
  }

  // Check event registration deadline
  const { data: event, error: eventError } = await serviceClient
    .from('events')
    .select('registration_deadline')
    .eq('id', eventId)
    .single();

  if (eventError || !event) {
    return { error: 'Event not found.' };
  }

  if (new Date() > new Date(event.registration_deadline)) {
    return { error: 'The registration deadline for this event has passed.' };
  }

  if (isRedisConfigured()) {
    try {
      const queue = getRegistrationQueue();
      await queue.add('register-student', {
        eventId,
        studentUserId: user.id,
      });

      revalidatePath(`/student/event/${eventId}`);
      revalidatePath('/student');

      return {
        success: true,
        message: 'Your registration request is queued. You will be registered shortly!',
      };
    } catch (error: unknown) {
      console.error('Queue error:', error);
      return { error: 'Failed to queue your registration. Please try again.' };
    }
  }

  // Direct registration fallback when Redis/BullMQ queue is not configured
  const { error: insertError } = await serviceClient.from('registrations').insert({
    event_id: eventId,
    student_user_id: user.id,
  });

  if (insertError) {
    if (insertError.code === '23505') {
      return { error: 'You are already registered for this event.' };
    }
    console.error('Registration insert error:', insertError);
    return { error: 'Failed to register for this event. Please try again.' };
  }

  revalidatePath(`/student/event/${eventId}`);
  revalidatePath('/student');

  return { success: true, message: 'Successfully registered for this event!' };
}
