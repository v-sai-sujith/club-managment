'use server';

import type { ClubAnnouncementRow, ClubMembershipRow } from '@repo/supabase';
import { revalidatePath } from 'next/cache';
import { createServerSideClient, createServiceClient } from '../../lib/supabase';
import { sendUserNotification } from './notifications';

export async function requestClubMembershipAction(clubId: string, note?: string) {
  if (!clubId) return { error: 'Club ID is required.' };

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Please sign in as a student to join a club.' };

  const serviceClient = createServiceClient();

  const { data: student } = await serviceClient
    .from('student_profiles')
    .select('name')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!student) {
    return { error: 'Only student accounts can join clubs.' };
  }

  const { data: club } = await serviceClient
    .from('clubs')
    .select('id, name, slug')
    .eq('id', clubId)
    .maybeSingle();

  if (!club) return { error: 'Club not found.' };

  const { data: existing } = await serviceClient
    .from('club_memberships')
    .select('*')
    .eq('club_id', clubId)
    .eq('student_user_id', user.id)
    .maybeSingle();

  if (existing) {
    if (existing.status === 'approved') {
      return { error: 'You are already a member of this club.' };
    }
    if (existing.status === 'pending') {
      return { error: 'Your membership request is already pending review.' };
    }
    // Re-apply if previously rejected
    const { error: updateErr } = await serviceClient
      .from('club_memberships')
      .update({
        status: 'pending',
        note: note?.trim() || null,
        joined_at: new Date().toISOString(),
        reviewed_at: null,
      })
      .eq('id', existing.id);
    if (updateErr) return { error: updateErr.message };
  } else {
    const { error: insertErr } = await serviceClient.from('club_memberships').insert({
      club_id: clubId,
      student_user_id: user.id,
      status: 'pending',
      role: 'member',
      note: note?.trim() || null,
    });
    if (insertErr) return { error: insertErr.message };
  }

  // Notify approved coordinators of the club
  const { data: coords } = await serviceClient
    .from('coordinator_profiles')
    .select('user_id')
    .eq('club_id', clubId)
    .eq('status', 'approved');

  await Promise.all(
    (coords || []).map((c) =>
      sendUserNotification(c.user_id, {
        title: 'New Club Join Request',
        message: `${student.name} requested to join ${club.name}.`,
        type: 'info',
        link: '/coordinator',
      })
    )
  );

  revalidatePath('/clubs');
  revalidatePath(`/clubs/${club.slug || club.id}`);
  revalidatePath('/student');
  revalidatePath('/coordinator');

  return { success: true, message: `Membership request sent to ${club.name}!` };
}

export async function withdrawClubMembershipAction(clubId: string) {
  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized.' };

  const serviceClient = createServiceClient();
  const { error } = await serviceClient
    .from('club_memberships')
    .delete()
    .eq('club_id', clubId)
    .eq('student_user_id', user.id);

  if (error) return { error: error.message };

  revalidatePath('/clubs');
  revalidatePath('/student');
  revalidatePath('/coordinator');
  return { success: true, message: 'Membership request cancelled.' };
}

export async function reviewMembershipRequestAction(
  membershipId: string,
  decision: 'approved' | 'rejected'
) {
  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized.' };

  const serviceClient = createServiceClient();
  const { data: coord } = await serviceClient
    .from('coordinator_profiles')
    .select('club_id, status, clubs(name)')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!coord || coord.status !== 'approved') {
    return { error: 'Unauthorized: approved coordinator access required.' };
  }

  const { data: membership } = await serviceClient
    .from('club_memberships')
    .select('id, club_id, student_user_id')
    .eq('id', membershipId)
    .maybeSingle();

  if (!membership || membership.club_id !== coord.club_id) {
    return { error: 'Membership request not found for your club.' };
  }

  const { error } = await serviceClient
    .from('club_memberships')
    .update({
      status: decision,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', membershipId);

  if (error) return { error: error.message };

  const clubName = (coord.clubs as unknown as { name: string } | null)?.name || 'the club';
  await sendUserNotification(membership.student_user_id, {
    title: decision === 'approved' ? 'Club Membership Approved' : 'Club Membership Update',
    message:
      decision === 'approved'
        ? `Welcome! Your request to join ${clubName} was approved.`
        : `Your request to join ${clubName} was not approved at this time.`,
    type: decision === 'approved' ? 'success' : 'warning',
    link: '/student?tab=clubs',
  });

  revalidatePath('/coordinator');
  revalidatePath('/student');
  revalidatePath('/clubs');
  return { success: true };
}

export async function updateMemberRoleAction(
  membershipId: string,
  role: ClubMembershipRow['role']
) {
  const allowedRoles: Array<ClubMembershipRow['role']> = ['member', 'volunteer', 'core', 'lead'];
  if (!allowedRoles.includes(role)) {
    return { error: 'Invalid member role.' };
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized.' };

  const serviceClient = createServiceClient();
  const { data: coord } = await serviceClient
    .from('coordinator_profiles')
    .select('club_id, status, clubs(name)')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!coord || coord.status !== 'approved') {
    return { error: 'Unauthorized.' };
  }

  const { data: membership } = await serviceClient
    .from('club_memberships')
    .select('id, club_id, student_user_id')
    .eq('id', membershipId)
    .maybeSingle();

  if (!membership || membership.club_id !== coord.club_id) {
    return { error: 'Member not found in your club.' };
  }

  const { error } = await serviceClient
    .from('club_memberships')
    .update({ role })
    .eq('id', membershipId);

  if (error) return { error: error.message };

  const clubName = (coord.clubs as unknown as { name: string } | null)?.name || 'your club';
  await sendUserNotification(membership.student_user_id, {
    title: 'Club Role Updated',
    message: `Your role in ${clubName} has been updated to ${role}.`,
    type: 'info',
    link: '/student?tab=clubs',
  });

  revalidatePath('/coordinator');
  revalidatePath('/student');
  return { success: true };
}

export async function postAnnouncementAction(formData: FormData) {
  const title = (formData.get('title') as string)?.trim();
  const content = (formData.get('content') as string)?.trim();
  const priorityRaw = ((formData.get('priority') as string) || 'normal') as ClubAnnouncementRow['priority'];

  if (!title || !content) {
    return { error: 'Announcement title and content are required.' };
  }
  if (!['normal', 'important', 'urgent'].includes(priorityRaw)) {
    return { error: 'Invalid priority.' };
  }

  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized.' };

  const serviceClient = createServiceClient();
  const { data: coord } = await serviceClient
    .from('coordinator_profiles')
    .select('user_id, club_id, status, clubs(name, slug)')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!coord || coord.status !== 'approved') {
    return { error: 'Only approved coordinators can post announcements.' };
  }

  const { error } = await serviceClient.from('club_announcements').insert({
    club_id: coord.club_id,
    author_id: coord.user_id,
    title,
    content,
    priority: priorityRaw,
  });

  if (error) return { error: error.message };

  const clubInfo = coord.clubs as unknown as { name: string; slug: string | null } | null;
  const { data: members } = await serviceClient
    .from('club_memberships')
    .select('student_user_id')
    .eq('club_id', coord.club_id)
    .eq('status', 'approved');

  await Promise.all(
    (members || []).map((m) =>
      sendUserNotification(m.student_user_id, {
        title: `${clubInfo?.name || 'Club'}: ${title}`,
        message: content.slice(0, 120),
        type: priorityRaw === 'urgent' ? 'warning' : 'info',
        link: clubInfo?.slug ? `/clubs/${clubInfo.slug}` : '/student?tab=clubs',
      })
    )
  );

  revalidatePath('/coordinator');
  revalidatePath('/clubs');
  if (clubInfo?.slug) revalidatePath(`/clubs/${clubInfo.slug}`);
  revalidatePath('/student');
  return { success: true };
}

export async function deleteAnnouncementAction(announcementId: string) {
  const supabase = await createServerSideClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Unauthorized.' };

  const serviceClient = createServiceClient();
  const { data: coord } = await serviceClient
    .from('coordinator_profiles')
    .select('club_id, status')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!coord || coord.status !== 'approved') {
    return { error: 'Unauthorized.' };
  }

  const { error } = await serviceClient
    .from('club_announcements')
    .delete()
    .eq('id', announcementId)
    .eq('club_id', coord.club_id);

  if (error) return { error: error.message };

  revalidatePath('/coordinator');
  revalidatePath('/clubs');
  return { success: true };
}
