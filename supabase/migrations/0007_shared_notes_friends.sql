-- Daily Keruv: share a note with the partner, all friends, or chosen friends. Extends 0004
-- (shared_notes) with 0006 (friends). Existing rows stay valid: they are partner shares
-- (to_partner defaults to true and their couple_id is set). Deleted with the author (on delete cascade). Unsharing stays a soft delete (deleted = true).
--
-- Not enforceable here: the Shabbat / Yom Tov quiet window. It depends on the user's location,
-- which stays on the device, so clients queue changes and send them after havdalah.

-- ---------------------------------------------------------------- columns

alter table public.shared_notes alter column couple_id drop not null;
alter table public.shared_notes
  add column to_partner boolean not null default true,
  add column to_all_friends boolean not null default false;
-- When a couple is deleted (leave_couple), a note also shared with friends must survive: the
-- couple link is cleared instead of deleting the row, so the ex-partner just stops seeing it
-- (the partner policy needs couple_id = my_couple_id()). Notes shared only with the partner
-- are hidden the same way; the client re-sends or drops them. No check ties to_partner to
-- couple_id, since clearing the link would break it; the insert/update policies enforce it.
alter table public.shared_notes drop constraint shared_notes_couple_id_fkey;
alter table public.shared_notes
  add constraint shared_notes_couple_id_fkey foreign key (couple_id)
  references public.couples (id) on delete set null;

create index shared_notes_author_idx on public.shared_notes (author_id);

create table public.shared_note_recipients (
  note_id uuid not null references public.shared_notes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (note_id, user_id)
);
create index shared_note_recipients_user_idx on public.shared_note_recipients (user_id);

-- ---------------------------------------------------------------- helpers
-- Security definer so the two tables' policies can refer to each other without recursing.
-- The parameter is not called `note`: that is also a column of shared_notes and would shadow it.

create function public.is_note_author(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.shared_notes where id = target and author_id = auth.uid())
$$;

create function public.is_note_recipient(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.shared_note_recipients where note_id = target and user_id = auth.uid()
  )
$$;

revoke execute on function public.is_note_author(uuid), public.is_note_recipient(uuid) from public, anon;
grant execute on function public.is_note_author(uuid), public.is_note_recipient(uuid) to authenticated;

-- A recipient must be a friend of the author (who is the caller).
create function public.shared_note_recipients_check()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_friend(new.user_id) then
    raise exception 'not_a_friend' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger shared_note_recipients_check
  before insert or update on public.shared_note_recipients
  for each row execute function public.shared_note_recipients_check();

-- ---------------------------------------------------------------- row-level security

drop policy shared_notes_select_own_couple on public.shared_notes;
drop policy shared_notes_insert_own on public.shared_notes;
drop policy shared_notes_update_own on public.shared_notes;
drop policy shared_notes_delete_own on public.shared_notes;

-- Readers: the author; the partner (same couple) if shared with the partner; a friend of the
-- author if shared with all friends or with them in particular.
create policy shared_notes_select_audience on public.shared_notes
  for select to authenticated
  using (
    author_id = auth.uid()
    or (to_partner and couple_id = public.my_couple_id())
    or (
      public.is_friend(author_id)
      and (to_all_friends or public.is_note_recipient(id))
    )
  );

-- Writers: only the author, as themselves; a partner share goes into their own couple.
create policy shared_notes_insert_own on public.shared_notes
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and (couple_id is null or couple_id = public.my_couple_id())
    and (not to_partner or couple_id = public.my_couple_id())
  );

create policy shared_notes_update_own on public.shared_notes
  for update to authenticated
  using (author_id = auth.uid())
  with check (
    author_id = auth.uid()
    and (couple_id is null or couple_id = public.my_couple_id())
    and (not to_partner or couple_id = public.my_couple_id())
  );

create policy shared_notes_delete_own on public.shared_notes
  for delete to authenticated
  using (author_id = auth.uid());

alter table public.shared_note_recipients enable row level security;

create policy shared_note_recipients_select on public.shared_note_recipients
  for select to authenticated
  using (user_id = auth.uid() or public.is_note_author(note_id));

create policy shared_note_recipients_insert on public.shared_note_recipients
  for insert to authenticated
  with check (public.is_note_author(note_id));

create policy shared_note_recipients_delete on public.shared_note_recipients
  for delete to authenticated
  using (public.is_note_author(note_id));

revoke all on public.shared_note_recipients from anon;
