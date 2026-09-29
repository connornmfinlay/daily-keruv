-- Daily Keruv: friends. Besides the partner, a user can add friends with a one-time invite code.
-- This migration builds only the friend graph; sharing notes, nudges and progress with friends
-- comes later. A friendship is one normalised row (user_a < user_b) so it cannot be duplicated.
-- Both sides may end it (unfriend). Deleted with either account (on delete cascade).
--
-- Not enforceable here: the Shabbat / Yom Tov quiet window. It depends on the user's location,
-- which stays on the device, so clients make no calls during it.

-- ---------------------------------------------------------------- tables

create table public.friend_invites (
  code text primary key check (code ~ '^[A-Z2-9]{6}$'),
  inviter uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid null references auth.users (id) on delete set null
);
create index friend_invites_inviter_created_idx on public.friend_invites (inviter, created_at);

create table public.friendships (
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);
create index friendships_user_b_idx on public.friendships (user_b);

-- ---------------------------------------------------------------- helpers

-- Whether this user is a friend of the caller. Bypasses RLS so policies can use it.
create function public.is_friend(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.friendships
    where user_a = least(uid, auth.uid()) and user_b = greatest(uid, auth.uid())
  )
$$;

revoke execute on function public.is_friend(uuid) from public, anon;
grant execute on function public.is_friend(uuid) to authenticated;

-- Extends 0005: the caller may also see their friends' profiles (display names).
create or replace function public.can_see_profile(uid uuid)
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
    or public.is_friend(uid)
$$;

revoke execute on function public.can_see_profile(uuid) from public, anon;
grant execute on function public.can_see_profile(uuid) to authenticated;

-- ---------------------------------------------------------------- row-level security
-- Invites and friendships are written only through the RPCs below. Either friend may delete
-- the friendship row (unfriend).

alter table public.friend_invites enable row level security;
alter table public.friendships enable row level security;

create policy friend_invites_select_own on public.friend_invites
  for select to authenticated
  using (inviter = auth.uid());

create policy friendships_select_own on public.friendships
  for select to authenticated
  using (auth.uid() in (user_a, user_b));

create policy friendships_delete_own on public.friendships
  for delete to authenticated
  using (auth.uid() in (user_a, user_b));

revoke all on public.friend_invites, public.friendships from anon;

-- ---------------------------------------------------------------- RPCs

-- Creates a 6-character friend invite code (7 days, single use). At most 10 per user per day.
create function public.create_friend_invite()
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  new_code text;
  -- No 0/O, 1/I/L: easy to read out loud and type.
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  i int;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  -- Tidy up: expired invites are useless (used ones stay until they expire, for the rate limit).
  delete from friend_invites where expires_at <= now();

  if (
    select count(*) from friend_invites
    where inviter = uid and created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  loop
    new_code := '';
    for i in 1..6 loop
      new_code := new_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into friend_invites (code, inviter) values (new_code, uid);
      exit;
    exception when unique_violation then
      -- Code taken: try another.
    end;
  end loop;

  return new_code;
end;
$$;

-- Makes the caller and the invite's inviter friends. Rejects an unknown or expired code, a used
-- code, the caller's own code and an existing friendship. Returns the new friend's id.
create function public.redeem_friend_invite(code text)
returns uuid
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  inv friend_invites%rowtype;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into inv from friend_invites
  where friend_invites.code = upper(trim(redeem_friend_invite.code)) and expires_at > now()
  for update;
  if not found then
    raise exception 'invalid_or_expired' using errcode = 'P0001';
  end if;
  if inv.used_by is not null then
    raise exception 'invite_used' using errcode = 'P0001';
  end if;
  if inv.inviter = uid then
    raise exception 'self_invite' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from friendships
    where user_a = least(uid, inv.inviter) and user_b = greatest(uid, inv.inviter)
  ) then
    raise exception 'already_friends' using errcode = 'P0001';
  end if;

  -- on conflict: two invites redeemed at once between the same pair.
  insert into friendships (user_a, user_b) values (least(uid, inv.inviter), greatest(uid, inv.inviter))
  on conflict do nothing;
  if not found then
    raise exception 'already_friends' using errcode = 'P0001';
  end if;
  update friend_invites set used_by = uid where friend_invites.code = inv.code;
  return inv.inviter;
end;
$$;

revoke execute on function public.create_friend_invite() from public, anon;
revoke execute on function public.redeem_friend_invite(text) from public, anon;
grant execute on function public.create_friend_invite() to authenticated;
grant execute on function public.redeem_friend_invite(text) to authenticated;
