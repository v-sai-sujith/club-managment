import type { ClubRow, EventRow } from '@repo/supabase';
import { createServiceClient, isSupabaseConfigured } from './supabase';
import { getRedisClient, getCachedData, setCachedData, isRedisConfigured } from './redis';

const CACHE_TTL = 45; // 45 seconds cache TTL

export type EventWithClub = EventRow & {
  clubs: Pick<ClubRow, 'name' | 'logo_url'> | null;
};

export async function getCachedClubs(): Promise<ClubRow[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    if (isRedisConfigured()) {
      const redis = getRedisClient();
      const cacheKey = 'clubs:list';

      const cached = await getCachedData<ClubRow[]>(redis, cacheKey);
      if (cached) {
        return cached;
      }

      const supabase = createServiceClient();
      const { data, error } = await supabase
        .from('clubs')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;

      if (data) {
        await setCachedData(redis, cacheKey, data, CACHE_TTL);
      }
      return data || [];
    }

    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('clubs')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching clubs:', error);
    // Fallback to database directly if Redis is offline
    try {
      const supabase = createServiceClient();
      const { data } = await supabase.from('clubs').select('*').order('name');
      return data || [];
    } catch {
      return [];
    }
  }
}

export async function getCachedEvents(clubId?: string): Promise<EventWithClub[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    if (isRedisConfigured()) {
      const redis = getRedisClient();
      const cacheKey = clubId ? `events:list:${clubId}` : 'events:list:all';

      const cached = await getCachedData<EventWithClub[]>(redis, cacheKey);
      if (cached) {
        return cached;
      }

      const supabase = createServiceClient();
      let query = supabase
        .from('events')
        .select('*, clubs(name, logo_url)')
        .order('start_date', { ascending: true });

      if (clubId) {
        query = query.eq('club_id', clubId);
      }

      const { data, error } = await query;
      if (error) throw error;

      const typedData = (data || []) as unknown as EventWithClub[];
      await setCachedData(redis, cacheKey, typedData, CACHE_TTL);
      return typedData;
    }

    const supabase = createServiceClient();
    let query = supabase
      .from('events')
      .select('*, clubs(name, logo_url)')
      .order('start_date', { ascending: true });

    if (clubId) {
      query = query.eq('club_id', clubId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as unknown as EventWithClub[];
  } catch (error) {
    console.error(`Error fetching events for club ${clubId || 'all'}:`, error);
    try {
      const supabase = createServiceClient();
      let query = supabase
        .from('events')
        .select('*, clubs(name, logo_url)')
        .order('start_date');
      if (clubId) query = query.eq('club_id', clubId);
      const { data } = await query;
      return (data || []) as unknown as EventWithClub[];
    } catch {
      return [];
    }
  }
}
