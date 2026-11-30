-- =====================================================================
-- Rento / RentLedger — production database schema (Supabase / Postgres)
--
-- Run the whole file in: Supabase Dashboard -> SQL Editor -> New query -> Run
-- It is idempotent: safe to run on a fresh project or re-run on an
-- existing one.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------

create table if not exists public.houses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null,
  address     text,
  location    text,
  due_day     int  not null default 5,
  rooms       text[] not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.rooms (
  id                         text primary key,
  house_id                   uuid not null references public.houses(id) on delete cascade,
  user_id                    uuid not null references auth.users(id) on delete cascade,
  name                       text not null,
  monthly_rent               numeric(12, 2) not null default 0,
  advance_amount             numeric(12, 2),
  tenant_name                text,
  tenant_phone               text,
  tenant_country_code        text default '+91',
  tenant_address_proof_type  text,
  tenant_address_proof_url   text,
  created_at                 timestamptz not null default now()
);

alter table public.rooms add column if not exists tenant_address_proof_name text;
alter table public.rooms add column if not exists tenant_address_proof_mime text;
alter table public.rooms add column if not exists tenant_address_proof_size int;
alter table public.rooms add column if not exists updated_at timestamptz not null default now();

create table if not exists public.payments (
  id            text primary key,
  house_id      uuid not null references public.houses(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  room_name     text,
  amount        numeric(12, 2) not null,
  payment_date  date not null,
  payment_mode  text not null default 'UPI',
  status        text not null default 'Paid',
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by         uuid references auth.users(id) on delete set null,
  created_by_name    text,
  created_by_email   text,
  deleted_at         timestamptz,
  deleted_by         uuid references auth.users(id) on delete set null,
  deleted_by_name    text,
  deleted_by_email   text
);

-- Existing deployments: add audit columns idempotently.
alter table public.payments add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.payments add column if not exists created_by_name text;
alter table public.payments add column if not exists created_by_email text;
alter table public.payments add column if not exists deleted_at timestamptz;
alter table public.payments add column if not exists deleted_by uuid references auth.users(id) on delete set null;
alter table public.payments add column if not exists deleted_by_name text;
alter table public.payments add column if not exists deleted_by_email text;

create table if not exists public.property_shares (
  id                   uuid primary key default gen_random_uuid(),
  house_id             uuid not null references public.houses(id) on delete cascade,
  owner_user_id        uuid not null references auth.users(id) on delete cascade,
  owner_email          text,
  shared_with_email    text not null,
  shared_with_user_id  uuid references auth.users(id) on delete set null,
  role                 text not null default 'viewer',
  invite_id            uuid,
  created_at           timestamptz not null default now()
);

-- Older deployments created shared_with_user_id as NOT NULL, which made
-- sharing with not-yet-registered emails impossible.
alter table public.property_shares alter column shared_with_user_id drop not null;

-- ---------------------------------------------------------------------
-- 2. Constraints (NOT VALID = enforced for new writes, existing rows
--    are not re-checked so the script never fails on legacy data)
-- ---------------------------------------------------------------------

do $$
begin
  alter table public.houses add constraint houses_name_len check (char_length(name) between 1 and 120) not valid;
exception when duplicate_object then null; end $$;
do $$
begin
  alter table public.houses add constraint houses_address_len check (char_length(coalesce(address, '')) <= 500 and char_length(coalesce(location, '')) <= 500) not valid;
exception when duplicate_object then null; end $$;
do $$
begin
  alter table public.houses add constraint houses_due_day_range check (due_day between 1 and 31) not valid;
exception when duplicate_object then null; end $$;

do $$
begin
  alter table public.rooms add constraint rooms_name_len check (char_length(name) between 1 and 80) not valid;
exception when duplicate_object then null; end $$;
do $$
begin
  alter table public.rooms add constraint rooms_amounts_non_negative check (monthly_rent >= 0 and coalesce(advance_amount, 0) >= 0) not valid;
exception when duplicate_object then null; end $$;
do $$
begin
  alter table public.rooms add constraint rooms_tenant_len check (
    char_length(coalesce(tenant_name, '')) <= 120
    and char_length(coalesce(tenant_phone, '')) <= 20
    and char_length(coalesce(tenant_country_code, '')) <= 6
    and char_length(coalesce(tenant_address_proof_type, '')) <= 40
    and char_length(coalesce(tenant_address_proof_url, '')) <= 500
    and char_length(coalesce(tenant_address_proof_name, '')) <= 200
  ) not valid;
exception when duplicate_object then null; end $$;

do $$
begin
  alter table public.payments add constraint payments_amount_positive check (amount > 0 and amount < 10000000000) not valid;
exception when duplicate_object then null; end $$;
-- Payment mode is free text ("Other" lets the user type their own), so only its length is bounded.
alter table public.payments drop constraint if exists payments_mode_valid;
do $$
begin
  alter table public.payments add constraint payments_mode_len check (char_length(payment_mode) between 1 and 40) not valid;
exception when duplicate_object then null; end $$;
do $$
begin
  alter table public.payments add constraint payments_status_valid check (status in ('Paid', 'Partial', 'Advance', 'Pending')) not valid;
exception when duplicate_object then null; end $$;
do $$
begin
  alter table public.payments add constraint payments_text_len check (char_length(id) <= 64 and char_length(coalesce(room_name, '')) <= 80 and char_length(coalesce(notes, '')) <= 1000) not valid;
exception when duplicate_object then null; end $$;

do $$
begin
  alter table public.property_shares add constraint shares_role_valid check (role in ('viewer', 'editor')) not valid;
exception when duplicate_object then null; end $$;
do $$
begin
  alter table public.property_shares add constraint shares_email_format check (
    shared_with_email = lower(shared_with_email)
    and char_length(shared_with_email) <= 254
    and shared_with_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ) not valid;
exception when duplicate_object then null; end $$;
do $$
begin
  alter table public.property_shares add constraint shares_house_email_unique unique (house_id, shared_with_email);
exception when duplicate_object or duplicate_table then null; end $$;

-- ---------------------------------------------------------------------
-- 3. Indexes
-- ---------------------------------------------------------------------

create index if not exists houses_user_id_idx            on public.houses (user_id);
create index if not exists rooms_house_id_idx            on public.rooms (house_id);
create index if not exists payments_house_date_idx       on public.payments (house_id, payment_date desc);
create index if not exists payments_user_id_idx          on public.payments (user_id);
create index if not exists shares_house_id_idx           on public.property_shares (house_id);
create index if not exists shares_owner_idx              on public.property_shares (owner_user_id);
create index if not exists shares_shared_user_idx        on public.property_shares (shared_with_user_id);
create index if not exists shares_shared_email_idx       on public.property_shares (shared_with_email);

-- ---------------------------------------------------------------------
-- 4. Access helpers (SECURITY DEFINER so they can read auth.users and
--    bypass RLS internally without policy recursion)
-- ---------------------------------------------------------------------

-- Email of the signed-in user, only once that email has been verified.
create or replace function public.current_verified_email()
returns text
language sql stable security definer set search_path = ''
as $$
  select lower(u.email)
  from auth.users u
  where u.id = auth.uid()
    and u.email_confirmed_at is not null
$$;

-- Houses the signed-in user may read (require_edit = false) or modify
-- (require_edit = true): owned houses plus houses shared with them.
create or replace function public.accessible_house_ids(require_edit boolean default false)
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select h.id
  from public.houses h
  where h.user_id = auth.uid()
  union
  select s.house_id
  from public.property_shares s
  where (not require_edit or s.role = 'editor')
    and (
      s.shared_with_user_id = auth.uid()
      or s.shared_with_email = public.current_verified_email()
    )
$$;

-- First folder of a storage object path is the house id.
create or replace function public.storage_house_id(object_name text)
returns uuid
language plpgsql immutable set search_path = ''
as $$
begin
  return split_part(object_name, '/', 1)::uuid;
exception when others then
  return null;
end;
$$;

revoke all on function public.current_verified_email() from public, anon;
revoke all on function public.accessible_house_ids(boolean) from public, anon;
grant execute on function public.current_verified_email() to authenticated;
grant execute on function public.accessible_house_ids(boolean) to authenticated;

-- ---------------------------------------------------------------------
-- 5. Integrity triggers
-- ---------------------------------------------------------------------

-- Houses: owner is always the creator; ownership can never be transferred
-- by an editor (previously an editor could overwrite user_id).
create or replace function public.houses_before_write()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.user_id := auth.uid();
    end if;
    new.created_at := now();
  else
    if new.user_id is distinct from old.user_id and auth.uid() is not null then
      raise exception 'Property ownership cannot be changed';
    end if;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists houses_before_write on public.houses;
create trigger houses_before_write
  before insert or update on public.houses
  for each row execute function public.houses_before_write();

-- Rooms & payments always belong to the house owner, regardless of
-- whether the owner or an editor wrote them.
create or replace function public.child_rows_before_write()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  owner_id uuid;
begin
  select h.user_id into owner_id from public.houses h where h.id = new.house_id;
  if owner_id is null then
    raise exception 'Property not found';
  end if;
  new.user_id := owner_id;
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- Payments: same ownership stamp + shared activity audit fields.
create or replace function public.payments_before_write()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  owner_id uuid;
begin
  select h.user_id into owner_id from public.houses h where h.id = new.house_id;
  if owner_id is null then
    raise exception 'Property not found';
  end if;
  new.user_id := owner_id;

  if tg_op = 'INSERT' then
    if new.created_by is null then
      new.created_by := auth.uid();
    end if;
  elsif tg_op = 'UPDATE' then
    new.created_at := old.created_at;
    new.created_by := old.created_by;
    new.created_by_name := coalesce(old.created_by_name, new.created_by_name);
    new.created_by_email := coalesce(old.created_by_email, new.created_by_email);
    if old.deleted_at is not null then
      new.deleted_at := old.deleted_at;
      new.deleted_by := old.deleted_by;
      new.deleted_by_name := old.deleted_by_name;
      new.deleted_by_email := old.deleted_by_email;
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists rooms_before_write on public.rooms;
create trigger rooms_before_write
  before insert or update on public.rooms
  for each row execute function public.child_rows_before_write();

drop trigger if exists payments_before_write on public.payments;
create trigger payments_before_write
  before insert or update on public.payments
  for each row execute function public.payments_before_write();

-- Shares: normalise email, stamp the real owner email (cannot be spoofed
-- in invitations) and link to an existing verified account if there is one.
create or replace function public.shares_before_write()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.shared_with_email := lower(trim(new.shared_with_email));
  select u.email into new.owner_email from auth.users u where u.id = new.owner_user_id;
  select u.id into new.shared_with_user_id
  from auth.users u
  where lower(u.email) = new.shared_with_email
    and u.email_confirmed_at is not null
  limit 1;
  -- created_at drives the invite-email rate limit, so clients cannot set it.
  if tg_op = 'INSERT' then
    new.created_at := now();
  else
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists shares_before_write on public.property_shares;
create trigger shares_before_write
  before insert or update on public.property_shares
  for each row execute function public.shares_before_write();

-- ---------------------------------------------------------------------
-- 6. Row Level Security
-- ---------------------------------------------------------------------

alter table public.houses          enable row level security;
alter table public.rooms           enable row level security;
alter table public.payments        enable row level security;
alter table public.property_shares enable row level security;

revoke all on public.houses, public.rooms, public.payments, public.property_shares from anon;
-- Newer projects no longer grant table access to the Data API roles by default; RLS still filters every row.
grant select, insert, update, delete on public.houses, public.rooms, public.payments, public.property_shares to authenticated;

-- Remove every policy created by earlier versions of the schema.
drop policy if exists "Users can manage their own houses"        on public.houses;
drop policy if exists "Users view owned or shared houses"        on public.houses;
drop policy if exists "Users insert owned houses"                on public.houses;
drop policy if exists "Users update owned or editor houses"      on public.houses;
drop policy if exists "Owners delete houses"                     on public.houses;
drop policy if exists "Users can manage their own rooms"         on public.rooms;
drop policy if exists "Users view owned or shared rooms"         on public.rooms;
drop policy if exists "Users write owned or editor rooms"        on public.rooms;
drop policy if exists "Users can manage their own payments"      on public.payments;
drop policy if exists "Users view owned or shared payments"      on public.payments;
drop policy if exists "Users write owned or editor payments"     on public.payments;
drop policy if exists "Owners and shared users view shares"      on public.property_shares;
drop policy if exists "Owners manage shares"                     on public.property_shares;

drop policy if exists houses_select on public.houses;
drop policy if exists houses_insert on public.houses;
drop policy if exists houses_update on public.houses;
drop policy if exists houses_delete on public.houses;
-- The direct owner check lets INSERT ... RETURNING see the new row, which the helper's snapshot can't yet.
create policy houses_select on public.houses for select to authenticated
  using (user_id = (select auth.uid()) or id in (select public.accessible_house_ids(false)));
create policy houses_insert on public.houses for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy houses_update on public.houses for update to authenticated
  using (id in (select public.accessible_house_ids(true)))
  with check (id in (select public.accessible_house_ids(true)));
create policy houses_delete on public.houses for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists rooms_select on public.rooms;
drop policy if exists rooms_insert on public.rooms;
drop policy if exists rooms_update on public.rooms;
drop policy if exists rooms_delete on public.rooms;
create policy rooms_select on public.rooms for select to authenticated
  using (house_id in (select public.accessible_house_ids(false)));
create policy rooms_insert on public.rooms for insert to authenticated
  with check (house_id in (select public.accessible_house_ids(true)));
create policy rooms_update on public.rooms for update to authenticated
  using (house_id in (select public.accessible_house_ids(true)))
  with check (house_id in (select public.accessible_house_ids(true)));
create policy rooms_delete on public.rooms for delete to authenticated
  using (house_id in (select public.accessible_house_ids(true)));

drop policy if exists payments_select on public.payments;
drop policy if exists payments_insert on public.payments;
drop policy if exists payments_update on public.payments;
drop policy if exists payments_delete on public.payments;
create policy payments_select on public.payments for select to authenticated
  using (house_id in (select public.accessible_house_ids(false)));
create policy payments_insert on public.payments for insert to authenticated
  with check (house_id in (select public.accessible_house_ids(true)));
create policy payments_update on public.payments for update to authenticated
  using (house_id in (select public.accessible_house_ids(true)))
  with check (house_id in (select public.accessible_house_ids(true)));
create policy payments_delete on public.payments for delete to authenticated
  using (house_id in (select public.accessible_house_ids(true)));

-- Only the owner of a house can share it (previously any user could create
-- a share row for any house id and grant themselves access).
drop policy if exists shares_select on public.property_shares;
drop policy if exists shares_insert on public.property_shares;
drop policy if exists shares_update on public.property_shares;
drop policy if exists shares_delete on public.property_shares;
create policy shares_select on public.property_shares for select to authenticated
  using (
    owner_user_id = (select auth.uid())
    or shared_with_user_id = (select auth.uid())
    or shared_with_email = (select public.current_verified_email())
  );
create policy shares_insert on public.property_shares for insert to authenticated
  with check (
    owner_user_id = (select auth.uid())
    and house_id in (select h.id from public.houses h where h.user_id = (select auth.uid()))
    and shared_with_email <> coalesce((select public.current_verified_email()), '')
  );
create policy shares_update on public.property_shares for update to authenticated
  using (owner_user_id = (select auth.uid()))
  with check (
    owner_user_id = (select auth.uid())
    and house_id in (select h.id from public.houses h where h.user_id = (select auth.uid()))
  );
-- Owners can revoke; collaborators can remove themselves.
create policy shares_delete on public.property_shares for delete to authenticated
  using (
    owner_user_id = (select auth.uid())
    or shared_with_user_id = (select auth.uid())
    or shared_with_email = (select public.current_verified_email())
  );

-- ---------------------------------------------------------------------
-- 7. Private storage for tenant ID proofs
--    Object path: <house_id>/<room_id>/<file name>
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('address-proofs', 'address-proofs', false, 5242880,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can upload address proofs" on storage.objects;
drop policy if exists "Users can view address proofs"   on storage.objects;
drop policy if exists address_proofs_select on storage.objects;
drop policy if exists address_proofs_insert on storage.objects;
drop policy if exists address_proofs_update on storage.objects;
drop policy if exists address_proofs_delete on storage.objects;

create policy address_proofs_select on storage.objects for select to authenticated
  using (bucket_id = 'address-proofs'
         and public.storage_house_id(name) in (select public.accessible_house_ids(false)));
create policy address_proofs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'address-proofs'
              and public.storage_house_id(name) in (select public.accessible_house_ids(true)));
create policy address_proofs_update on storage.objects for update to authenticated
  using (bucket_id = 'address-proofs'
         and public.storage_house_id(name) in (select public.accessible_house_ids(true)));
create policy address_proofs_delete on storage.objects for delete to authenticated
  using (bucket_id = 'address-proofs'
         and public.storage_house_id(name) in (select public.accessible_house_ids(true)));
