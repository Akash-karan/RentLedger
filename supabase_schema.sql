-- ===================================================
-- RentLedger Database Schema for Supabase (PostgreSQL)
-- Copy and paste this script into:
-- Supabase Dashboard -> SQL Editor -> Run
-- ===================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Houses Table
CREATE TABLE IF NOT EXISTS public.houses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    address TEXT,
    location TEXT,
    due_day INT NOT NULL DEFAULT 5,
    rooms TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Rooms Table
CREATE TABLE IF NOT EXISTS public.rooms (
    id TEXT PRIMARY KEY,
    house_id UUID REFERENCES public.houses(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    monthly_rent NUMERIC(12, 2) NOT NULL DEFAULT 0,
    advance_amount NUMERIC(12, 2),
    tenant_name TEXT,
    tenant_phone TEXT,
    tenant_country_code TEXT DEFAULT '+91',
    tenant_address_proof_type TEXT,
    tenant_address_proof_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Payments Table
CREATE TABLE IF NOT EXISTS public.payments (
    id TEXT PRIMARY KEY,
    house_id UUID REFERENCES public.houses(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    room_name TEXT,
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    payment_date DATE NOT NULL,
    payment_mode TEXT NOT NULL DEFAULT 'UPI',
    status TEXT NOT NULL DEFAULT 'Paid',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.houses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies (Landlords access only their own data)
CREATE POLICY "Users can manage their own houses" ON public.houses
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own rooms" ON public.rooms
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own payments" ON public.payments
    FOR ALL USING (auth.uid() = user_id);

-- 7. Storage Bucket for Address Proof Documents
INSERT INTO storage.buckets (id, name, public) 
VALUES ('address-proofs', 'address-proofs', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can upload address proofs" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'address-proofs');

CREATE POLICY "Users can view address proofs" ON storage.objects
    FOR SELECT USING (bucket_id = 'address-proofs');
