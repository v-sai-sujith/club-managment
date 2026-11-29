import {
  slugifyClubName,
  type ClubRow,
  type EventRow,
  type NotificationRow,
} from '@repo/supabase';
import { createServerSideClient, createServiceClient, isSupabaseConfigured } from './supabase';
import { getRedisClient, getCachedData, setCachedData, isRedisConfigured } from './redis';

const CACHE_TTL = 45;

export type EventWithClub = EventRow & {
  clubs: Pick<ClubRow, 'name' | 'logo_url' | 'slug' | 'category'> | null;
};

export interface PlatformStats {
  activeClubs: number;
  upcomingEvents: number;
  registeredStudents: number;
}

export interface CurrentSessionContext {
  userId: string;
  email: string;
  role: 'student' | 'coordinator' | 'admin';
  name: string;
  avatarUrl: string | null;
}

export async function getCachedClubs(includeArchived = false): Promise<ClubRow[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const fetchFromDb = async () => {
    const supabase = createServiceClient();
    const { data, error } = await supabase.from('clubs').select('*').order('name', { ascending: true });
    if (error) throw error;
    const clubs = (data || []).map((club) => ({
      ...club,
      slug: club.slug || slugifyClubName(club.name),
      category: club.category || 'General',
      is_archived: Boolean(club.is_archived),
    }));
    return includeArchived ? clubs : clubs.filter((c) => !c.is_archived);
  };

  try {
    if (isRedisConfigured()) {
      const redis = getRedisClient();
      const cacheKey = includeArchived ? 'clubs:list:all' : 'clubs:list';
      const cached = await getCachedData<ClubRow[]>(redis, cacheKey);
      if (cached) return cached;
      const clubs = await fetchFromDb();
      await setCachedData(redis, cacheKey, clubs, CACHE_TTL);
      return clubs;
    }
    return await fetchFromDb();
  } catch (error) {
    console.error('Error fetching clubs:', error);
    try {
      return await fetchFromDb();
    } catch {
      return [];
    }
  }
}

export async function getClubBySlugOrId(slugOrId: string): Promise<ClubRow | null> {
  const clubs = await getCachedClubs(false);
  const bySlug = clubs.find(
    (c) => (c.slug || slugifyClubName(c.name)).toLowerCase() === slugOrId.toLowerCase()
  );
  if (bySlug) return bySlug;
  return clubs.find((c) => c.id === slugOrId) || null;
}

export async function getCachedEvents(clubId?: string): Promise<EventWithClub[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const fetchFromDb = async (): Promise<EventWithClub[]> => {
    const supabase = createServiceClient();
    let query = supabase
      .from('events')
      .select('*, clubs(name, logo_url, slug, category)')
      .order('start_date', { ascending: true });

    if (clubId) {
      query = query.eq('club_id', clubId);
    }

    const { data, error } = await query;
    if (error) {
      // Fallback if clubs doesn't have slug/category migrated yet
      let fallback = supabase
        .from('events')
        .select('*, clubs(name, logo_url)')
        .order('start_date', { ascending: true });
      if (clubId) {
        fallback = fallback.eq('club_id', clubId);
      }
      const res2 = await fallback;
      if (res2.error) throw res2.error;
      return (res2.data || []) as unknown as EventWithClub[];
    }
    return (data || []) as unknown as EventWithClub[];
  };

  try {
    if (isRedisConfigured()) {
      const redis = getRedisClient();
      const cacheKey = clubId ? `events:list:${clubId}` : 'events:list:all';
      const cached = await getCachedData<EventWithClub[]>(redis, cacheKey);
      if (cached) return cached;
      const events = await fetchFromDb();
      await setCachedData(redis, cacheKey, events, CACHE_TTL);
      return events;
    }
    return await fetchFromDb();
  } catch (error) {
    console.error(`Error fetching events for club ${clubId || 'all'}:`, error);
    try {
      return await fetchFromDb();
    } catch {
      return [];
    }
  }
}

export async function getEventRegistrationCounts(): Promise<Record<string, number>> {
  if (!isSupabaseConfigured()) return {};
  try {
    const supabase = createServiceClient();
    const { data } = await supabase.from('registrations').select('event_id');
    const counts: Record<string, number> = {};
    for (const row of data || []) {
      counts[row.event_id] = (counts[row.event_id] || 0) + 1;
    }
    return counts;
  } catch {
    return {};
  }
}

export async function getPlatformOverviewStats(): Promise<PlatformStats> {
  if (!isSupabaseConfigured()) {
    return { activeClubs: 0, upcomingEvents: 0, registeredStudents: 0 };
  }
  try {
    const supabase = createServiceClient();
    const [clubs, { count: eventCount }, { count: studentCount }] = await Promise.all([
      getCachedClubs(false),
      supabase
        .from('events')
        .select('*', { count: 'exact', head: true })
        .in('status', ['upcoming', 'ongoing']),
      supabase.from('student_profiles').select('*', { count: 'exact', head: true }),
    ]);

    return {
      activeClubs: clubs.length,
      upcomingEvents: eventCount || 0,
      registeredStudents: studentCount || 0,
    };
  } catch {
    return { activeClubs: 0, upcomingEvents: 0, registeredStudents: 0 };
  }
}

export async function getUserNotifications(userId: string): Promise<NotificationRow[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(15);
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

export async function getCurrentSessionContext(): Promise<CurrentSessionContext | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createServerSideClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const serviceClient = createServiceClient();
    const { data: profile } = await serviceClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile) return null;

    if (profile.role === 'student') {
      const { data: student } = await serviceClient
        .from('student_profiles')
        .select('name, avatar_url')
        .eq('user_id', user.id)
        .maybeSingle();
      return {
        userId: user.id,
        email: profile.email,
        role: 'student',
        name: student?.name || profile.email,
        avatarUrl: student?.avatar_url || null,
      };
    }

    if (profile.role === 'coordinator') {
      const { data: coord } = await serviceClient
        .from('coordinator_profiles')
        .select('name, photo_url')
        .eq('user_id', user.id)
        .maybeSingle();
      return {
        userId: user.id,
        email: profile.email,
        role: 'coordinator',
        name: coord?.name || profile.email,
        avatarUrl: coord?.photo_url || null,
      };
    }

    return {
      userId: user.id,
      email: profile.email,
      role: 'admin',
      name: profile.email,
      avatarUrl: null,
    };
  } catch {
    return null;
  }
}
