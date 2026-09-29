-- Daily Keruv: display names. Each person sets a short name in Settings; it is shown to their
-- partner (and, after the friends migration, to friends) instead of "your partner". Nothing
-- else about the person is stored here. Deleted with the account (on delete cascade).
--
-- Not enforceable here: the Shabbat / Yom Tov quiet window. It depends on the user's location,
-- which stays on the device, so clients queue a changed name and send it after havdalah.

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 40),
  updated_at timestamptz not null default now()
);

-- The server sets updated_at, so it never depends on device clocks.
create function public.profiles_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch
  before update on public.profiles
  for each row execute function public.profiles_touch();

-- ---------------------------------------------------------------- helpers

-- Whether the caller may see this user's profile: their own, or a member of their own couple.
-- Bypasses RLS on members so the policy does not recurse. The friends migration extends it.
create function public.can_see_profile(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select uid = auth.uid()
    or exists (
      select 1 from public.members
      where user_id = uid and couple_id = public.my_couple_id()
    )
$$;

revoke execute on function public.can_see_profile(uuid) from public, anon;
grant execute on function public.can_see_profile(uuid) to authenticated;

-- ---------------------------------------------------------------- row-level security

alter table public.profiles enable row level security;

-- A user reads their own name and the names of their couple's members.
create policy profiles_select_visible on public.profiles
  for select to authenticated
  using (public.can_see_profile(user_id));

-- A user writes only their own row.
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (user_id = auth.uid());

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on public.profiles from anon;
