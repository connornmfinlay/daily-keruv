-- Daily Keruv: joint streak sync (pairing + shared streak event log).
-- Clients sign in anonymously. Only what the joint streak needs is stored here.

-- ---------------------------------------------------------------- tables

create table public.couples (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  joined_at timestamptz not null default now()
);
create index members_couple_id_idx on public.members (couple_id);

create table public.invites (
  code text primary key check (code ~ '^[A-Z2-9]{6}$'),
  couple_id uuid not null references public.couples (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null
);
create index invites_couple_id_idx on public.invites (couple_id);

create table public.streak_events (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  author uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('dayCompleted', 'appOpenedDuringRest')),
  day text null check (day ~ '^\d{4}-\d{2}-\d{2}$'),
  window_id text null check (char_length(window_id) <= 64),
  created_at timestamptz not null default now(),
  client_id text not null unique check (char_length(client_id) <= 64),
  check (
    (kind = 'dayCompleted' and day is not null and window_id is null)
    or (kind = 'appOpenedDuringRest' and window_id is not null and day is null)
  )
);
create index streak_events_couple_created_idx on public.streak_events (couple_id, created_at);

-- ---------------------------------------------------------------- helpers

-- The caller's couple, bypassing RLS so policies on members do not recurse.
create function public.my_couple_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select couple_id from public.members where user_id = auth.uid()
$$;

revoke execute on function public.my_couple_id() from public, anon;
grant execute on function public.my_couple_id() to authenticated;

-- ---------------------------------------------------------------- row-level security
-- A member can read only their own couple's rows. Couples, members and invites are
-- written only through the RPCs below; streak events are append-only by their author.

alter table public.couples enable row level security;
alter table public.members enable row level security;
alter table public.invites enable row level security;
alter table public.streak_events enable row level security;

create policy couples_select_own on public.couples
  for select to authenticated
  using (id = public.my_couple_id());

create policy members_select_own_couple on public.members
  for select to authenticated
  using (couple_id = public.my_couple_id());

create policy invites_select_own_couple on public.invites
  for select to authenticated
  using (couple_id = public.my_couple_id());

create policy streak_events_select_own_couple on public.streak_events
  for select to authenticated
  using (couple_id = public.my_couple_id());

create policy streak_events_insert_own on public.streak_events
  for insert to authenticated
  with check (couple_id = public.my_couple_id() and author = auth.uid());

revoke all on public.couples, public.members, public.invites, public.streak_events from anon;

-- ---------------------------------------------------------------- RPCs

-- Creates a 6-character invite code (48 h) for the caller's couple, creating the couple
-- (with the caller as its first member) if needed.
create function public.create_invite()
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  cid uuid;
  new_code text;
  -- No 0/O, 1/I/L: easy to read out loud and type.
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  i int;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select couple_id into cid from members where user_id = uid;
  if cid is null then
    insert into couples default values returning id into cid;
    insert into members (user_id, couple_id) values (uid, cid);
  elsif (select count(*) from members where couple_id = cid) >= 2 then
    raise exception 'couple_full' using errcode = 'P0001';
  end if;

  -- One live invite per couple.
  delete from invites where couple_id = cid or expires_at <= now();

  loop
    new_code := '';
    for i in 1..6 loop
      new_code := new_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into invites (code, couple_id, created_by, expires_at)
      values (new_code, cid, uid, now() + interval '48 hours');
      exit;
    exception when unique_violation then
      -- Code taken: try another.
    end;
  end loop;

  return new_code;
end;
$$;

-- Adds the caller to the invite's couple if the code is unexpired and the couple has
-- fewer than 2 members. Returns the couple id. Invites are single use.
create function public.redeem_invite(code text)
returns uuid
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  inv invites%rowtype;
  own uuid;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into inv from invites
  where invites.code = upper(trim(redeem_invite.code)) and expires_at > now()
  for update;
  if not found then
    raise exception 'invalid_or_expired' using errcode = 'P0001';
  end if;

  -- Serialise joins to the same couple so the 2-member cap holds.
  perform 1 from couples where id = inv.couple_id for update;

  select couple_id into own from members where user_id = uid;
  if own = inv.couple_id then
    return own;
  end if;
  if own is not null then
    if (select count(*) from members where couple_id = own) > 1 then
      raise exception 'already_paired' using errcode = 'P0001';
    end if;
    -- Leaving a couple nobody else has joined yet: drop it.
    delete from couples where id = own;
  end if;

  if (select count(*) from members where couple_id = inv.couple_id) >= 2 then
    raise exception 'couple_full' using errcode = 'P0001';
  end if;

  insert into members (user_id, couple_id) values (uid, inv.couple_id);
  delete from invites where invites.code = inv.code;
  return inv.couple_id;
end;
$$;

revoke execute on function public.create_invite() from public, anon;
revoke execute on function public.redeem_invite(text) from public, anon;
grant execute on function public.create_invite() to authenticated;
grant execute on function public.redeem_invite(text) to authenticated;
