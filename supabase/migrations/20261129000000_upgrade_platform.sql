-- Additive Production Upgrade Migration for ClubPulse
-- Safe and idempotent on top of 20260722000000_schema.sql

-- ----------------------------------------------------
-- 1. CLUBS ENHANCEMENTS
-- ----------------------------------------------------
ALTER TABLE public.clubs
    ADD COLUMN IF NOT EXISTS slug TEXT,
    ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'General',
    ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

UPDATE public.clubs
SET slug = TRIM(BOTH '-' FROM LOWER(REGEXP_REPLACE(name, '[^a-zA-Z0-9]+', '-', 'g')))
WHERE slug IS NULL OR slug = '';

CREATE UNIQUE INDEX IF NOT EXISTS clubs_slug_unique_idx ON public.clubs (slug);

-- ----------------------------------------------------
-- 2. STUDENT PROFILES ENHANCEMENTS
-- ----------------------------------------------------
ALTER TABLE public.student_profiles
    ADD COLUMN IF NOT EXISTS usn TEXT,
    ADD COLUMN IF NOT EXISTS branch TEXT,
    ADD COLUMN IF NOT EXISTS semester INTEGER,
    ADD COLUMN IF NOT EXISTS avatar_url TEXT,
    ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}';

-- ----------------------------------------------------
-- 3. COORDINATOR PROFILES ENHANCEMENTS
-- ----------------------------------------------------
ALTER TABLE public.coordinator_profiles
    ADD COLUMN IF NOT EXISTS review_notes TEXT,
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

-- ----------------------------------------------------
-- 4. EVENTS ENHANCEMENTS
-- ----------------------------------------------------
ALTER TABLE public.events
    ADD COLUMN IF NOT EXISTS capacity INTEGER,
    ADD COLUMN IF NOT EXISTS venue TEXT,
    ADD COLUMN IF NOT EXISTS agenda TEXT,
    ADD COLUMN IF NOT EXISTS registration_fee NUMERIC NOT NULL DEFAULT 0;

-- ----------------------------------------------------
-- 5. REGISTRATIONS ENHANCEMENTS (QR TICKET + CHECK-IN)
-- ----------------------------------------------------
ALTER TABLE public.registrations
    ADD COLUMN IF NOT EXISTS ticket_code TEXT,
    ADD COLUMN IF NOT EXISTS attended BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS checked_in_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.registrations
    ALTER COLUMN ticket_code SET DEFAULT ('CP-' || UPPER(SUBSTR(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 10)));

UPDATE public.registrations
SET ticket_code = 'CP-' || UPPER(SUBSTR(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 10))
WHERE ticket_code IS NULL OR ticket_code = '';

CREATE UNIQUE INDEX IF NOT EXISTS registrations_ticket_code_unique_idx ON public.registrations (ticket_code);

-- ----------------------------------------------------
-- 6. TRANSACTIONS ENHANCEMENTS (CATEGORY + RECEIPTS)
-- ----------------------------------------------------
ALTER TABLE public.transactions
    ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'General',
    ADD COLUMN IF NOT EXISTS receipt_url TEXT,
    ADD COLUMN IF NOT EXISTS notes TEXT;

-- ----------------------------------------------------
-- 7. NEW TABLE: club_memberships
-- ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.club_memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
    student_user_id UUID NOT NULL REFERENCES public.student_profiles(user_id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'lead', 'volunteer', 'core')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    note TEXT,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ,
    UNIQUE (club_id, student_user_id)
);

ALTER TABLE public.club_memberships ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow students and club coordinators to read memberships" ON public.club_memberships;
CREATE POLICY "Allow students and club coordinators to read memberships"
    ON public.club_memberships FOR SELECT
    USING (
        auth.uid() = student_user_id
        OR public.is_approved_coordinator_for_club(club_id)
    );

DROP POLICY IF EXISTS "Allow students to request club membership" ON public.club_memberships;
CREATE POLICY "Allow students to request club membership"
    ON public.club_memberships FOR INSERT
    WITH CHECK (auth.uid() = student_user_id);

DROP POLICY IF EXISTS "Allow students to withdraw pending membership" ON public.club_memberships;
CREATE POLICY "Allow students to withdraw pending membership"
    ON public.club_memberships FOR DELETE
    USING (auth.uid() = student_user_id);

DROP POLICY IF EXISTS "Allow club coordinators to manage memberships" ON public.club_memberships;
CREATE POLICY "Allow club coordinators to manage memberships"
    ON public.club_memberships FOR UPDATE
    USING (public.is_approved_coordinator_for_club(club_id));

-- ----------------------------------------------------
-- 8. NEW TABLE: club_announcements
-- ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.club_announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES public.coordinator_profiles(user_id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'important', 'urgent')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.club_announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to club announcements" ON public.club_announcements;
CREATE POLICY "Allow public read access to club announcements"
    ON public.club_announcements FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Allow club coordinators to manage announcements" ON public.club_announcements;
CREATE POLICY "Allow club coordinators to manage announcements"
    ON public.club_announcements FOR ALL
    USING (public.is_approved_coordinator_for_club(club_id));

-- ----------------------------------------------------
-- 9. NEW TABLE: notifications
-- ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning')),
    link TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow users to read own notifications" ON public.notifications;
CREATE POLICY "Allow users to read own notifications"
    ON public.notifications FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow users to update own notifications" ON public.notifications;
CREATE POLICY "Allow users to update own notifications"
    ON public.notifications FOR UPDATE
    USING (auth.uid() = user_id);

-- ----------------------------------------------------
-- 10. GRANTS FOR NEW & UPDATED TABLES
-- ----------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;

GRANT SELECT ON public.clubs, public.events, public.club_announcements TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.profiles,
    public.student_profiles,
    public.clubs,
    public.coordinator_profiles,
    public.events,
    public.registrations,
    public.transactions,
    public.club_memberships,
    public.club_announcements,
    public.notifications
TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
