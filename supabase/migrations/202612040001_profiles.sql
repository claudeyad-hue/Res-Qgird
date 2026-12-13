-- Run this migration only in the dedicated ResQGrid Supabase project.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  phone text not null default '',
  organization text not null default 'Disaster Management Authority',
  role text not null default 'viewer' check (role in ('admin','operator','responder','medical','hospital_admin','viewer','government_authority','police','fire_department','rescue_team','volunteer')),
  requested_role text check (requested_role is null or requested_role in ('operator','government_authority','police','fire_department','medical','rescue_team','volunteer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_email_idx on public.profiles (lower(email));
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, organization) on public.profiles to authenticated;

drop policy if exists "profile owner can read" on public.profiles;
create policy "profile owner can read" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "profile owner can update permitted fields" on public.profiles;
create policy "profile owner can update permitted fields" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create or replace function public.create_resqgrid_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
declare requested text;
begin
  requested := new.raw_user_meta_data ->> 'role';
  if requested not in ('operator','government_authority','police','fire_department','medical','rescue_team','volunteer') then
    requested := 'volunteer';
  end if;
  insert into public.profiles (id, full_name, email, phone, organization, role, requested_role)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', ''), 100),
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'phone', ''), 50),
    left(coalesce(new.raw_user_meta_data ->> 'organization', 'Disaster Management Authority'), 200),
    'viewer', requested
  ) on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_resqgrid on auth.users;
create trigger on_auth_user_created_resqgrid after insert on auth.users
for each row execute function public.create_resqgrid_profile();
