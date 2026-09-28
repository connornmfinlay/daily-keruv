-- Daily Keruv: partner nudges. A small preset encouragement one partner sends the other,
-- shown the next time the recipient opens the app (no push). Only the id, kind and dates are
-- stored. Deleted with the couple (leave_couple cascades).
--
-- Not enforceable here: the Shabbat / Yom Tov quiet window. It depends on the user's location,
-- which stays on the device, so clients neither send nor show nudges during it.

create table public.nudges (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  sender uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('cheer', 'thinking', 'together')),
  -- The sender's civil day. One nudge per sender per day (the rate limit).
  day text not null check (day ~ '^\d{4}-\d{2}-\d{2}$'),
  created_at timestamptz not null default now(),
  client_id text not null unique check (char_length(client_id) <= 64),
  unique (sender, day)
);
create index nudges_couple_day_idx on public.nudges (couple_id, day);

alter table public.nudges enable row level security;

-- A member reads only their own couple's nudges.
create policy nudges_select_own_couple on public.nudges
  for select to authenticated
  using (couple_id = public.my_couple_id());

-- A member sends only as themselves, into their own couple, for a day that is today's date
-- in some timezone (give or take a day), so the one-per-day limit cannot be dodged by
-- inventing days. No update or delete policies: nudges are append-only.
create policy nudges_insert_own on public.nudges
  for insert to authenticated
  with check (
    couple_id = public.my_couple_id()
    and sender = auth.uid()
    and day::date between (current_date - 1) and (current_date + 1)
  );

revoke all on public.nudges from anon;
