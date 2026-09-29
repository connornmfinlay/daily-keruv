-- Daily Keruv: progress summaries. One row per user holding only five numbers (streak, level, xp,
-- shabbatot kept, last update) so friends can see each other's progress. No reading history,
-- notes, location or dates. Users may turn sharing off in Settings, which deletes their row.
-- Deleted with the account (on delete cascade).
--
-- Not enforceable here: the Shabbat / Yom Tov quiet window. It depends on the user's location,
-- which stays on the device, so clients make no calls during it.

create table public.progress_summaries (
  user_id uuid primary key references auth.users (id) on delete cascade,
  streak int not null default 0 check (streak >= 0),
  level int not null default 1 check (level >= 1),
  xp int not null default 0 check (xp >= 0),
  shabbatot int not null default 0 check (shabbatot >= 0),
  updated_at timestamptz not null default now()
);

alter table public.progress_summaries enable row level security;

-- Read your own row and your friends' rows.
create policy progress_summaries_select on public.progress_summaries
  for select to authenticated
  using (user_id = auth.uid() or public.is_friend(user_id));

-- Write your own row only (upsert = insert + update); delete it to stop sharing.
create policy progress_summaries_insert_own on public.progress_summaries
  for insert to authenticated
  with check (user_id = auth.uid());

create policy progress_summaries_update_own on public.progress_summaries
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy progress_summaries_delete_own on public.progress_summaries
  for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.progress_summaries from anon, public;
grant select, insert, update, delete on public.progress_summaries to authenticated;
