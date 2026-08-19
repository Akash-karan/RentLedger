-- ====================================================================
-- RentLedger Database Migration: Property Sharing & RBAC Schema
-- Run this in Supabase Dashboard -> SQL Editor
-- ====================================================================

-- 1. Property Invites Table
CREATE TABLE IF NOT EXISTS public.property_invites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    token TEXT UNIQUE NOT NULL,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    owner_email TEXT NOT NULL,
    invitee_email TEXT NOT NULL,
    house_ids UUID[] NOT NULL DEFAULT '{}',
    role TEXT NOT NULL CHECK (role IN ('viewer', 'editor')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now() + interval '7 days') NOT NULL
);

-- 2. Property Shares Table
CREATE TABLE IF NOT EXISTS public.property_shares (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invite_id UUID REFERENCES public.property_invites(id) ON DELETE CASCADE,
    house_id UUID REFERENCES public.houses(id) ON DELETE CASCADE NOT NULL,
    shared_with_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    shared_with_email TEXT NOT NULL,
    owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    owner_email TEXT,
    role TEXT NOT NULL CHECK (role IN ('viewer', 'editor')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(house_id, shared_with_user_id)
);

-- 3. Enable RLS
ALTER TABLE public.property_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_shares ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies for Property Invites
DROP POLICY IF EXISTS "Owners manage their invites" ON public.property_invites;
CREATE POLICY "Owners manage their invites" ON public.property_invites
    FOR ALL USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Invitees read their invites" ON public.property_invites;
CREATE POLICY "Invitees read their invites" ON public.property_invites
    FOR SELECT USING (auth.jwt() ->> 'email' = invitee_email);

-- 5. RLS Policies for Property Shares
DROP POLICY IF EXISTS "Owners and shared users view shares" ON public.property_shares;
CREATE POLICY "Owners and shared users view shares" ON public.property_shares
    FOR SELECT USING (auth.uid() = owner_user_id OR auth.uid() = shared_with_user_id);

DROP POLICY IF EXISTS "Owners manage shares" ON public.property_shares;
CREATE POLICY "Owners manage shares" ON public.property_shares
    FOR ALL USING (auth.uid() = owner_user_id);

-- 6. Update Houses RLS Policies (Allow Read & Scoped Write)
DROP POLICY IF EXISTS "Users can manage their own houses" ON public.houses;
DROP POLICY IF EXISTS "Users view owned or shared houses" ON public.houses;
CREATE POLICY "Users view owned or shared houses" ON public.houses
    FOR SELECT USING (
        auth.uid() = user_id 
        OR id IN (SELECT house_id FROM public.property_shares WHERE shared_with_user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Users insert owned houses" ON public.houses;
CREATE POLICY "Users insert owned houses" ON public.houses
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update owned or editor houses" ON public.houses;
CREATE POLICY "Users update owned or editor houses" ON public.houses
    FOR UPDATE USING (
        auth.uid() = user_id 
        OR id IN (SELECT house_id FROM public.property_shares WHERE shared_with_user_id = auth.uid() AND role = 'editor')
    );

DROP POLICY IF EXISTS "Owners delete houses" ON public.houses;
CREATE POLICY "Owners delete houses" ON public.houses
    FOR DELETE USING (auth.uid() = user_id);

-- 7. Update Rooms RLS Policies
DROP POLICY IF EXISTS "Users can manage their own rooms" ON public.rooms;
DROP POLICY IF EXISTS "Users view owned or shared rooms" ON public.rooms;
CREATE POLICY "Users view owned or shared rooms" ON public.rooms
    FOR SELECT USING (
        auth.uid() = user_id 
        OR house_id IN (SELECT house_id FROM public.property_shares WHERE shared_with_user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Users write owned or editor rooms" ON public.rooms;
CREATE POLICY "Users write owned or editor rooms" ON public.rooms
    FOR ALL USING (
        auth.uid() = user_id 
        OR house_id IN (SELECT house_id FROM public.property_shares WHERE shared_with_user_id = auth.uid() AND role = 'editor')
    );

-- 8. Update Payments RLS Policies
DROP POLICY IF EXISTS "Users can manage their own payments" ON public.payments;
DROP POLICY IF EXISTS "Users view owned or shared payments" ON public.payments;
CREATE POLICY "Users view owned or shared payments" ON public.payments
    FOR SELECT USING (
        auth.uid() = user_id 
        OR house_id IN (SELECT house_id FROM public.property_shares WHERE shared_with_user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Users write owned or editor payments" ON public.payments;
CREATE POLICY "Users write owned or editor payments" ON public.payments
    FOR ALL USING (
        auth.uid() = user_id 
        OR house_id IN (SELECT house_id FROM public.property_shares WHERE shared_with_user_id = auth.uid() AND role = 'editor')
    );
