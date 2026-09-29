-- Daily Keruv: nudges between friends. The same small presets partners send each other, shown
-- the next time the recipient opens the app (no push). Only ids, kind and dates are stored.
-- Deleted with either user (auth.users cascade).
--
-- Not enforceable here: the Shabbat / Yom Tov quiet window (it depends on the user's location,
-- which stays on the device), so clients neither send nor show nudges during it.

create table public.friend_nudges (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references auth.users (id) on delete cascade,
  recipient uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('cheer', 'thinking', 'together')),
  -- The sender's civil day. One nudge per friend per day (the rate limit).
  day text not null check (day ~ '^\d{4}-\d{2}-\d{2}$'),
  created_at timestamptz not null default now(),
  client_id text not null unique check (char_length(client_id) <= 64),
  check (sender <> recipient),
  unique (sender, recipient, day)
);
create index friend_nudges_recipient_day_idx on public.friend_nudges (recipient, day);

alter table public.friend_nudges enable row level security;

-- Read only nudges you sent or received.
create policy friend_nudges_select_own on public.friend_nudges
  for select to authenticated
  using (sender = auth.uid() or recipient = auth.uid());

-- Send only as yourself, to a current friend, for a day that is today's date in some
-- timezone (give or take a day), so the one-per-day limit cannot be dodged by inventing days.
-- No update or delete policies: nudges are append-only.
create policy friend_nudges_insert_own on public.friend_nudges
  for insert to authenticated
  with check (
    sender = auth.uid()
    and public.is_friend(recipient)
    and day::date between (current_date - 1) and (current_date + 1)
  );

revoke all on public.friend_nudges from anon;
