-- Daily Keruv: notes shared with the partner. Notes are private and on-device by default; a
-- user can share a single highlight with its note. Only that note, its quote and its place
-- (book, ref, words) are stored. Unsharing is a soft delete (deleted = true) so the partner's
-- device learns to drop it. Deleted with the couple (leave_couple cascades).
--
-- Not enforceable here: the Shabbat / Yom Tov quiet window. It depends on the user's location,
-- which stays on the device, so clients queue changes and send them after havdalah.

create table public.shared_notes (
  -- Chosen by the client, so a queued change can be re-sent safely (upsert on id).
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  -- The anchor holds the quote whole (up to 2000 characters, e.g. Hebrew with nikud at up to
  -- 4 bytes each) plus a few small fields.
  anchor jsonb not null check (jsonb_typeof(anchor) = 'object' and pg_column_size(anchor) <= 12288
    and char_length(anchor ->> 'quote') <= 2000),
  quote text not null check (char_length(quote) <= 2000),
  note text not null default '' check (char_length(note) <= 2000),
  color text not null check (color in ('gold', 'blue', 'green')),
  book_id text not null check (char_length(book_id) <= 128),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);
create index shared_notes_couple_updated_idx on public.shared_notes (couple_id, updated_at);

-- The server sets updated_at, so clients can pull "changed since" without trusting device clocks.
create function public.shared_notes_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger shared_notes_touch
  before update on public.shared_notes
  for each row execute function public.shared_notes_touch();

alter table public.shared_notes enable row level security;

-- A member reads only their own couple's shared notes.
create policy shared_notes_select_own_couple on public.shared_notes
  for select to authenticated
  using (couple_id = public.my_couple_id());

-- A member writes only their own notes, as themselves, into their own couple.
create policy shared_notes_insert_own on public.shared_notes
  for insert to authenticated
  with check (couple_id = public.my_couple_id() and author_id = auth.uid());

create policy shared_notes_update_own on public.shared_notes
  for update to authenticated
  using (couple_id = public.my_couple_id() and author_id = auth.uid())
  with check (couple_id = public.my_couple_id() and author_id = auth.uid());

create policy shared_notes_delete_own on public.shared_notes
  for delete to authenticated
  using (couple_id = public.my_couple_id() and author_id = auth.uid());

revoke all on public.shared_notes from anon;
