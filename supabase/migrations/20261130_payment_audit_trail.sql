-- Payment audit trail: who entered / who deleted, soft-delete tombstones.
-- Safe to re-run. Apply in Supabase SQL Editor if CLI is not linked.

alter table public.payments add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.payments add column if not exists created_by_name text;
alter table public.payments add column if not exists created_by_email text;
alter table public.payments add column if not exists deleted_at timestamptz;
alter table public.payments add column if not exists deleted_by uuid references auth.users(id) on delete set null;
alter table public.payments add column if not exists deleted_by_name text;
alter table public.payments add column if not exists deleted_by_email text;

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

drop trigger if exists payments_before_write on public.payments;
create trigger payments_before_write
  before insert or update on public.payments
  for each row execute function public.payments_before_write();
